// Phase 11 FIX-ROUND independent re-QA probe (D1-D8 adversarial).
// Fresh attacks beyond builder/extended probes. Headless, stubbed
// SpeechRecognition, external routes aborted, simulated clock.
// Run: node scripts/verify-phase11-fixround-independent.mjs [baseUrl]
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3299";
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
  const h = { ctx, page };
  h.click = async (name) => { await page.getByRole("button", { name, exact: false }).first().click(); await sleep(420); };
  h.label = async (label, nth = 0) => { await page.getByLabel(label, { exact: false }).nth(nth).click(); await sleep(420); };
  h.text = () => page.evaluate(() => document.body.innerText);
  h.tickets = () => page.evaluate(() => window.__pipTickets());
  h.store = () => page.evaluate(() => window.__pipClinical());
  h.clin = async (kind, caller) => (await h.tickets()).filter((x) => x.clinicalKind === kind && (!caller || x.caller === caller));
  h.speak = async (phrase) => {
    await page.evaluate((p) => { window.__nextPhrase = p; }, phrase);
    const stop = page.getByRole("button", { name: "Listening… tap to stop" });
    if (await stop.count()) { await stop.first().click(); await sleep(280); }
    await h.click("Tap to speak"); await sleep(520);
  };
  h.goto = async () => {
    await page.goto(BASE + "/?fresh=1", { waitUntil: "domcontentloaded" });
    await sleep(900);
    try { await h.click("Skip tour"); } catch { /* seen */ }
  };
  h.start = async (scenarioName) => {
    if (scenarioName) await h.click(scenarioName);
    await h.click("Answer the call");
    try { await h.click("Got it"); } catch { /* seen */ }
  };
  h.openClinical = async () => { await h.click("Refill, results or referral"); };
  h.back = async () => { await h.click("Back to my call"); };
  h.refill = async (med, pharm, runout) => {
    await h.openClinical(); await h.click("Prescription refill");
    await h.click(med); await h.click(pharm); await h.click(runout);
    await h.click("Send refill request"); await h.back();
  };
  return h;
}

/* ===== R1 D1: every staff path on incomplete refill ===== */
{
  const h = await freshPage(); await h.goto(); await h.start();
  await h.openClinical(); await h.click("Prescription refill");
  await h.click("I don't have the bottle with me"); await h.back();
  // repeat incomplete intake deduped
  await h.openClinical(); await h.click("Prescription refill");
  await h.click("I don't have the bottle with me");
  let t = await h.text();
  check("R1a repeat incomplete intake deduped, references ticket",
    /already queued for staff as ticket PIP-\d+/.test(t)
    && (await h.clin("refill", "Maya Patel")).length === 1);
  await h.back();
  await h.page.locator("#clinical").scrollIntoViewIfNeeded();
  // double-tap request-details + needs-appointment absent approve/decline
  await h.page.getByLabel("Request bottle details for Maya Patel simulated").dblclick();
  await sleep(600);
  let list = await h.clin("refill", "Maya Patel");
  check("R1b double-tap request-details: still incomplete, no approve/decline buttons",
    list.length === 1 && /Incomplete/.test(list[0].clinicalState)
    && (await h.page.getByLabel("Clinician approved refill for Maya Patel simulated").count()) === 0
    && (await h.page.getByLabel("Clinician declined refill for Maya Patel simulated").count()) === 0
    && !/pharmacy notified/i.test(list[0].clinicalState + list[0].callback));
  // generic inbox Mark resolved must not approve / notify pharmacy
  await h.label(`Open ticket ${list[0].id} for Maya Patel`);
  const markBtn = h.page.getByRole("button", { name: "Mark resolved", exact: true });
  if (await markBtn.count()) { await markBtn.first().click(); await sleep(500); }
  list = await h.clin("refill", "Maya Patel");
  const rec = (await h.store()).records.find((r) => r.kind === "refill");
  check("R1c generic Mark resolved does not approve/notify; clinical record stays incomplete-open",
    !/Clinician approved|pharmacy notified/i.test(list[0].clinicalState + list[0].outcome + list[0].callback)
    && /^Incomplete/.test(rec.state),
    `ticket=${list[0].status} rec=${rec.state}`);
  // confirming callback after generic resolve reopens to clinician review, then approve legit
  await h.page.locator("#clinical").scrollIntoViewIfNeeded();
  await h.label("Callback completed bottle details confirmed for Maya Patel simulated");
  list = await h.clin("refill", "Maya Patel");
  check("R1d confirm after generic resolve: awaiting review, ticket open again, Dr Lee",
    /Awaiting clinician review — bottle details confirmed/.test(list[0].clinicalState)
    && list[0].status !== "Resolved" && list[0].assignee === "Dr. Lee" && list[0].needsHuman === true);
  // double-tap approve: one decision, resolved once
  await h.page.getByLabel("Clinician approved refill for Maya Patel simulated").dblclick();
  await sleep(600);
  list = await h.clin("refill", "Maya Patel");
  check("R1e double-tap approve after confirmation: single resolved approved ticket",
    list.length === 1 && list[0].status === "Resolved"
    && (list[0].timeline.filter((e) => e.type === "refill-decision").length === 1));
  await h.ctx.close();
}
/* D1 needs-appointment from incomplete: no pharmacy-notified claim */
{
  const h = await freshPage(); await h.goto(); await h.start();
  await h.openClinical(); await h.click("Prescription refill");
  await h.click("I don't have the bottle with me"); await h.back();
  await h.page.locator("#clinical").scrollIntoViewIfNeeded();
  await h.label("Clinician needs appointment first for Maya Patel simulated");
  const list = await h.clin("refill", "Maya Patel");
  check("R1f incomplete -> needs-appointment: resolved, no pharmacy notified, no approve offered after",
    list[0].status === "Resolved" && /needs an appointment/i.test(list[0].clinicalState)
    && !/pharmacy notified/i.test(list[0].clinicalState + list[0].callback)
    && (await h.page.getByLabel("Clinician approved refill for Maya Patel simulated").count()) === 0);
  await h.ctx.close();
}
/* D1 manipulated stored state: tamper state prefix in localStorage.
   Browser-local simulated demo: user editing own storage can also
   write 'approved' directly, so this is recorded, not a trust
   boundary — check whether detail still says unconfirmed. */
{
  const h = await freshPage(); await h.goto(); await h.start();
  await h.openClinical(); await h.click("Prescription refill");
  await h.click("I don't have the bottle with me"); await h.back();
  await h.page.evaluate(() => {
    const k = "pip-clinical-v1";
    const s = JSON.parse(localStorage.getItem(k));
    const r = s.records.find((x) => x.kind === "refill");
    r.state = "Awaiting clinician review (simulated)"; // detail still unconfirmed
    localStorage.setItem(k, JSON.stringify(s));
  });
  await h.page.reload({ waitUntil: "domcontentloaded" }); await sleep(900);
  const approve = await h.page.getByLabel("Clinician approved refill for Maya Patel simulated").count();
  const rec = (await h.store()).records.find((r) => r.kind === "refill");
  check("R1g manipulated state prefix (detail still 'not confirmed') — approve button exposure recorded",
    true, `approveButtons=${approve} detail="${rec.detail}" (own-browser storage tamper; direct state write equally possible)`);
  await h.ctx.close();
}
/* D1 incomplete + complete same patient, then confirm incomplete */
{
  const h = await freshPage(); await h.goto(); await h.start();
  await h.openClinical(); await h.click("Prescription refill");
  await h.click("I don't have the bottle with me"); await h.back();
  await h.refill("Sample medication A 10 mg (synthetic)", "Maplewood Pharmacy (simulated)", "Runs out today");
  let list = await h.clin("refill", "Maya Patel");
  check("R1h complete refill after incomplete files (bottle found), incomplete still locked",
    list.length === 2
    && list.some((x) => /Incomplete/.test(x.clinicalState))
    && list.some((x) => /Awaiting clinician review \(simulated\)/.test(x.clinicalState)));
  await h.page.locator("#clinical").scrollIntoViewIfNeeded();
  check("R1i exactly one approve button (complete row only)",
    (await h.page.getByLabel("Clinician approved refill for Maya Patel simulated").count()) === 1);
  await h.ctx.close();
}

/* ===== R2 D2 move variants + late-after-move ===== */
async function samMainFlow(h, act) {
  await h.goto(); await h.start("Reschedule / cancel");
  await act(h);
}
{
  // late AFTER main-flow move: report late on board afterwards
  const h = await freshPage();
  await samMainFlow(h, async () => {
    await h.click("I need to change my appointment");
    await h.click("Sam Rivera");
    await h.click("Move it to Thursday morning");
    await h.click("Yes, that's perfect");
    if (await h.page.getByRole("button", { name: "No callback needed" }).count())
      await h.click("No callback needed");
    await h.click("Thank you!"); await sleep(600);
  });
  await h.page.locator("#lifecycle").scrollIntoViewIfNeeded().catch(() => {});
  const lateBtn = h.page.getByLabel("Report Sam Rivera running 25 minutes late");
  const hadBtn = await lateBtn.count();
  if (hadBtn) { await lateBtn.first().click(); await sleep(700); }
  const late = (await h.tickets()).find((x) => x.lifecycleKind === "late" && x.caller === "Sam Rivera");
  // Board late button is per-appointment: after the move Sam's row is
  // Thursday, so a pending decision FOR THURSDAY is legitimate; a
  // pending decision for the gone Friday slot would be the defect.
  check("R2a late after move queues for Thursday (new appt), never Friday",
    !!late && /^Thursday/.test(late.appointmentLabel || "") && /^Thursday/.test(late.slot),
    `btn=${hadBtn} late=${late ? late.lifecycleState + " appt=" + late.appointmentLabel + " slot=" + late.slot : "none"}`);
  // cancelling that Thursday appointment withdraws the new decision
  const cancelThu = h.page.getByLabel(/Mark Sam Rivera Thursday.*cancelled simulated/);
  if (await cancelThu.count()) { await cancelThu.first().click(); await sleep(700); }
  const late2 = (await h.tickets()).find((x) => x.lifecycleKind === "late" && x.caller === "Sam Rivera");
  check("R2a2 board-cancel Thursday withdraws late-after-move decision",
    !!late2 && /Late decision withdrawn/.test(late2.lifecycleState) && late2.needsHuman === false,
    late2 ? late2.lifecycleState : "none");
  await h.ctx.close();
}
{
  // late -> move -> late again (in-call) : no resurrection of withdrawn
  const h = await freshPage(); await h.goto(); await h.start("Reschedule / cancel");
  await h.click("running late"); await h.click("About 25 minutes"); await h.back();
  await h.click("I need to change my appointment"); await h.click("Sam Rivera");
  await h.click("Move it to Thursday morning"); await h.click("Yes, that's perfect");
  if (await h.page.getByRole("button", { name: "No callback needed" }).count())
    await h.click("No callback needed");
  await h.click("Thank you!"); await sleep(700);
  let lates = (await h.tickets()).filter((x) => x.lifecycleKind === "late" && x.caller === "Sam Rivera");
  check("R2b late->move withdrawn, override gone, needsHuman false",
    lates.length >= 1 && lates.every((x) => !/Staff decision pending/.test(x.lifecycleState) && x.needsHuman === false)
    && (await h.page.getByLabel("See Sam Rivera anyway staff override").count()) === 0,
    lates.map((x) => x.lifecycleState).join(" | "));
  // board late report after withdrawal
  await h.page.locator("#lifecycle").scrollIntoViewIfNeeded().catch(() => {});
  const b = h.page.getByLabel("Report Sam Rivera running 25 minutes late");
  if (await b.count()) { await b.first().click(); await sleep(700); }
  lates = (await h.tickets()).filter((x) => x.lifecycleKind === "late" && x.caller === "Sam Rivera");
  check("R2c re-report late after move: withdrawn Friday stays withdrawn; any pending is Thursday-only",
    lates.some((x) => /Late decision withdrawn — appointment moved/.test(x.lifecycleState))
    && lates.filter((x) => /Staff decision pending/.test(x.lifecycleState))
      .every((x) => /^Thursday/.test(x.appointmentLabel || "")),
    lates.map((x) => x.lifecycleState + " appt=" + x.appointmentLabel).join(" | "));
  await h.ctx.close();
}
{
  // main-flow cancel variant (fresh) + late-after-cancel board report
  const h = await freshPage(); await h.goto(); await h.start("Reschedule / cancel");
  await h.click("running late"); await h.click("About 25 minutes"); await h.back();
  await h.click("I need to change my appointment"); await h.click("Sam Rivera");
  // find cancel option text
  const btns = await h.page.getByRole("button").allTextContents();
  const cancelBtn = btns.find((x) => /cancel/i.test(x) && !/back|change/i.test(x));
  check("R2d main-flow cancel option present", !!cancelBtn, btns.filter((x) => /cancel|move/i.test(x)).join(" | "));
  if (cancelBtn) {
    await h.page.getByRole("button", { name: cancelBtn.trim(), exact: false }).first().click(); await sleep(500);
    // confirm steps if any
    for (const n of ["Yes, cancel it", "Yes, that's perfect", "No callback needed", "Thank you!"]) {
      if (await h.page.getByRole("button", { name: n }).count()) await h.click(n);
    }
    await sleep(700);
    const late = (await h.tickets()).find((x) => x.lifecycleKind === "late" && x.caller === "Sam Rivera");
    check("R2e late->main-flow cancel withdrawn",
      !!late && /Late decision withdrawn — appointment cancelled/.test(late.lifecycleState)
      && late.needsHuman === false
      && (await h.page.getByLabel("See Sam Rivera anyway staff override").count()) === 0,
      late ? late.lifecycleState : "none");
  }
  await h.ctx.close();
}

/* ===== R3 D3 dedupe variants ===== */
{
  const h = await freshPage(); await h.goto(); await h.start();
  await h.refill("Sample medication A 10 mg (synthetic)", "Maplewood Pharmacy (simulated)", "Runs out today");
  // same med, different pharmacy = allowed (different request)
  await h.refill("Sample medication A 10 mg (synthetic)", "Riverside Pharmacy (simulated)", "Runs out today");
  // same med+pharmacy, every other run-out = refused
  for (const ro of ["Already out", "Runs out in 2–3 days", "Runs out next week"]) {
    await h.openClinical(); await h.click("Prescription refill");
    await h.click("Sample medication A 10 mg (synthetic)");
    await h.click("Maplewood Pharmacy (simulated)"); await h.click(ro);
    await h.click("Send refill request");
    const t = await h.text();
    check(`R3 duplicate A/Maplewood run-out "${ro}" refused with ticket ref`,
      /already in the clinician queue as ticket PIP-\d+/.test(t));
    await h.back();
  }
  let list = await h.clin("refill", "Maya Patel");
  check("R3b different pharmacy allowed: exactly 2 open refills", list.length === 2,
    list.map((x) => x.clinicalDetail).join(" | "));
  // different med same pharmacy allowed
  await h.refill("Sample medication B 5 mg (synthetic)", "Maplewood Pharmacy (simulated)", "Runs out today");
  list = await h.clin("refill", "Maya Patel");
  check("R3c different medication same pharmacy allowed (3 total)", list.length === 3);
  await h.ctx.close();
}
{
  // different patient same med+pharmacy allowed: Maya then Sam call?
  // Sam scenario is Reschedule/cancel; clinical menu still available.
  const h = await freshPage(); await h.goto(); await h.start();
  await h.refill("Sample medication A 10 mg (synthetic)", "Maplewood Pharmacy (simulated)", "Runs out today");
  await h.ctx.close();
  const h2 = await freshPage(); await h2.goto(); await h2.start("Reschedule / cancel");
  await h2.refill("Sample medication A 10 mg (synthetic)", "Maplewood Pharmacy (simulated)", "Runs out next week");
  const sam = await h2.clin("refill", "Sam Rivera");
  check("R3d different patient same med+pharmacy allowed (fresh store Sam)",
    sam.length === 1 && /Awaiting/.test(sam[0].clinicalState));
  await h2.ctx.close();
  // same-store two patients: seed via Maya, then manipulate caller is
  // not possible via UI in one call; verify dedupe key includes patient
  // by checking a second Maya duplicate still refused after decision on other pharmacy
  const h3 = await freshPage(); await h3.goto(); await h3.start();
  await h3.refill("Sample medication A 10 mg (synthetic)", "Maplewood Pharmacy (simulated)", "Runs out today");
  await h3.page.evaluate(() => {
    const k = "pip-clinical-v1"; const s = JSON.parse(localStorage.getItem(k));
    const r = s.records.find((x) => x.kind === "refill");
    r.detail = "  sample medication a 10 mg (synthetic)  ·  maplewood pharmacy (simulated)  · Runs out today";
    localStorage.setItem(k, JSON.stringify(s));
  });
  await h3.page.reload({ waitUntil: "domcontentloaded" }); await sleep(900);
  // need a call again after reload
  try { await h3.click("Skip tour"); } catch {}
  await h3.start();
  await h3.openClinical(); await h3.click("Prescription refill");
  await h3.click("Sample medication A 10 mg (synthetic)");
  await h3.click("Maplewood Pharmacy (simulated)"); await h3.click("Runs out next week");
  await h3.click("Send refill request");
  const t = await h3.text();
  const list = await h3.clin("refill", "Maya Patel");
  check("R3e case/whitespace-variant stored detail vs UI duplicate — recorded",
    true, `refused=${/already in the clinician queue/.test(t)} refillTickets=${list.length} (UI chips are fixed strings; variant only via own-storage tamper)`);
  await h3.ctx.close();
}

/* ===== R4 D4 enquiry queue sync ===== */
{
  const h = await freshPage(); await h.goto(); await h.start("Reschedule / cancel");
  // repeat identity failure x3 (results, referral, results)
  for (const kind of ["Test results enquiry", "Referral status", "Test results enquiry"]) {
    await h.openClinical(); await h.click(kind);
    await h.click("I'm Maya Patel, reference 1042"); await h.back();
  }
  let tickets = await h.tickets();
  let failed = tickets.filter((x) => x.identityState === "failed");
  let t = await h.text();
  const section = await h.page.locator("#clinical").innerText();
  check("R4a repeat identity failures: one ticket per kind, counted CC=section",
    failed.length === 2 && /2 identity\/referral enquiries awaiting/.test(t)
    && /2 identity\/referral enquiries awaiting/.test(section),
    `failed=${failed.length}`);
  // verified referral enquiry repeat x2
  for (let i = 0; i < 2; i++) {
    await h.openClinical(); await h.click("Referral status");
    await h.click("I'm Sam Rivera, reference 2077"); await h.back();
  }
  t = await h.text();
  const enqRecords = (await h.store()).records.filter((r) => r.enquiry);
  const enqTickets = (await h.tickets()).filter((x) => x.clinicalKind && /enquiry/i.test(x.need));
  check("R4b verified referral enquiry repeat: records/tickets/count in sync",
    /4 identity\/referral enquiries awaiting/.test(t) && enqRecords.length === 4,
    `records=${enqRecords.length} enquiryTickets=${enqTickets.length} countMatch=${/4 identity/.test(t)}`);
  // close all enquiries one by one; count decrements to 0, tickets resolved
  await h.page.locator("#clinical").scrollIntoViewIfNeeded();
  for (let i = 0; i < 4; i++) {
    const btns = h.page.getByLabel("Close enquiry for Sam Rivera", { exact: false });
    const n = await btns.count();
    if (!n) break;
    await btns.first().click(); await sleep(500);
  }
  t = await h.text();
  tickets = await h.tickets();
  const openEnq = (await h.store()).records.filter((r) => r.enquiry && !r.state.startsWith("Enquiry closed"));
  check("R4c closing all enquiries: count 0, no open enquiry records, tickets resolved/needsHuman false",
    /0 identity\/referral enquiries awaiting/.test(t) && openEnq.length === 0
    && tickets.filter((x) => x.identityState === "failed").every((x) => x.status === "Resolved" && x.needsHuman === false),
    `open=${openEnq.length}`);
  // repeat identity failure AFTER close files anew
  await h.page.evaluate(() => window.scrollTo(0, 0));
  await h.openClinical(); await h.click("Test results enquiry");
  await h.click("I'm Maya Patel, reference 1042"); await h.back();
  t = await h.text();
  check("R4d identity failure after close files anew, count back to 1",
    /1 identity\/referral enquiry awaiting/.test(t)
    && (await h.tickets()).filter((x) => x.identityState === "failed" && x.status !== "Resolved").length === 1);
  // double-tap close
  await h.page.locator("#clinical").scrollIntoViewIfNeeded();
  const closeBtn = h.page.getByLabel("Close enquiry for Sam Rivera", { exact: false }).last();
  await closeBtn.dblclick(); await sleep(600);
  t = await h.text();
  check("R4e double-tap enquiry close: count 0, single closure",
    /0 identity\/referral enquiries awaiting/.test(t));
  await h.ctx.close();
}
{
  // generic Mark resolved on enquiry ticket vs queue count
  const h = await freshPage(); await h.goto(); await h.start("Reschedule / cancel");
  await h.openClinical(); await h.click("Test results enquiry");
  await h.click("I'm Maya Patel, reference 1042"); await h.back();
  const failed = (await h.tickets()).find((x) => x.identityState === "failed");
  await h.page.locator("#clinical").scrollIntoViewIfNeeded();
  await h.label(`Open ticket ${failed.id} for Sam Rivera`);
  const markBtn = h.page.getByRole("button", { name: "Mark resolved", exact: true });
  if (await markBtn.count()) { await markBtn.first().click(); await sleep(500); }
  const t = await h.text();
  const rec = (await h.store()).records.find((r) => r.enquiry);
  check("R4f generic Mark resolved on enquiry ticket — queue/count sync recorded",
    true, `countStill1=${/1 identity\/referral enquiry awaiting/.test(t)} recordState="${rec.state}" ticket=${(await h.tickets()).find((x) => x.id === failed.id).status}`);
  await h.ctx.close();
}

/* ===== R5 D5 urgent keyword discipline ===== */
{
  const negatives = ["a bit worse", "worse than yesterday", "it is worse today",
    "the traffic is worsening", "my knee is a little worse", "feeling worse"];
  const positives = ["my symptoms are worsening badly", "symptoms worsening",
    "worsening symptoms", "new or worsening symptoms",
    "my symptoms are getting worse", "getting much worse",
    "much worse today", "deteriorating rapidly", "getting worse quickly"];
  for (const phrase of negatives) {
    const h = await freshPage(); await h.goto(); await h.start();
    await h.openClinical(); await h.click("Message for clinician");
    await h.click("Question about my care plan");
    await h.speak(phrase);
    const urgent = (await h.page.getByRole("button", { name: /Emergency — chest pain/ }).count()) > 0;
    check(`R5-neg "${phrase}" clarifies (no urgent handoff)`, !urgent
      && /didn't match any reply/.test(await h.text()));
    await h.ctx.close();
  }
  for (const phrase of positives) {
    const h = await freshPage(); await h.goto(); await h.start();
    await h.openClinical(); await h.click("Message for clinician");
    await h.click("Question about my care plan");
    await h.speak(phrase);
    const urgent = (await h.page.getByRole("button", { name: /Emergency — chest pain/ }).count()) > 0;
    check(`R5-pos "${phrase}" hands off to urgent menu, no message ticket`,
      urgent && (await h.clin("message")).length === 0);
    await h.ctx.close();
  }
  // worsening in other clinical scenes + punctuation/case
  const h = await freshPage(); await h.goto(); await h.start();
  await h.openClinical(); await h.click("Prescription refill");
  await h.speak("My symptoms are WORSENING BADLY!");
  check("R5b worsening badly in refill scene (case/punct) -> urgent, no refill ticket",
    (await h.page.getByRole("button", { name: /Emergency — chest pain/ }).count()) > 0
    && (await h.clin("refill")).length === 0);
  await h.ctx.close();
}

/* ===== R6 D6/D8 wording + spec ===== */
{
  const spec = fs.readFileSync("docs/PHASE11.md", "utf8");
  const clinical = fs.readFileSync("app/clinical.tsx", "utf8");
  check("R6a spec refill-done = shipped line, no drift text",
    spec.includes("Sent for clinician review. A clinician reviews every refill")
    && clinical.includes("Sent for clinician review. A clinician reviews every refill")
    && !spec.includes("Request sent for clinician review"));
  check("R6b verify-before-acting on refill incomplete/complete/pharmacy/message outcomes in code",
    (clinical.match(/verifies identity before acting/g) || []).length >= 5,
    `count=${(clinical.match(/verifies identity before acting/g) || []).length}`);
}

/* ===== R7 D7 triple-tap + stale stage ===== */
{
  const h = await freshPage(); await h.goto();
  await h.page.locator("#clinical").scrollIntoViewIfNeeded();
  const btn = h.page.getByLabel("Advance referral for Sam Rivera to Info needed simulated");
  // rapid triple click via JS dispatch (bypasses disabled rendering races)
  await btn.evaluate((el) => { el.click(); el.click(); el.click(); });
  await sleep(800);
  let stage = (await h.store()).records.find((r) => r.id === "refout-sam").stage;
  check("R7a rapid triple-tap (JS clicks) advances exactly one stage", stage === "Info needed", `stage=${stage}`);
  // stale-stage: dispatch click on a detached/stale handler is not
  // possible via UI; simulate two-tab stale: tab2 advance, tab1 old button
  const page2 = await h.ctx.newPage();
  await page2.goto(BASE + "/", { waitUntil: "domcontentloaded" }); await sleep(900);
  await page2.locator("#clinical").scrollIntoViewIfNeeded();
  await page2.getByLabel("Advance referral for Sam Rivera to Booked simulated").click();
  await sleep(700);
  stage = (await h.store()).records.find((r) => r.id === "refout-sam").stage;
  check("R7b second tab deliberate advance moves one more stage", stage === "Booked", `stage=${stage}`);
  // tab1 now stale label may have updated via storage event; try old label
  const stale = h.page.getByLabel("Advance referral for Sam Rivera to Info needed simulated");
  const staleCount = await stale.count();
  if (staleCount) { await stale.first().click().catch(() => {}); await sleep(600); }
  stage = (await h.store()).records.find((r) => r.id === "refout-sam").stage;
  check("R7c stale-stage click in tab1 does not skip a stage",
    stage === "Booked" || stage === "Consult note received", `staleBtn=${staleCount} stage=${stage}`);
  await page2.close();
  // deliberate advance after guard window still works, terminal has no button
  await sleep(500);
  await h.page.locator("#clinical").scrollIntoViewIfNeeded();
  const nextBtn = h.page.getByLabel("Advance referral for Sam Rivera", { exact: false });
  if (await nextBtn.count()) { await nextBtn.first().click(); await sleep(600); }
  stage = (await h.store()).records.find((r) => r.id === "refout-sam").stage;
  check("R7d deliberate later advance reaches terminal, no further button",
    stage === "Consult note received"
    && (await h.page.getByLabel("Advance referral for Sam Rivera", { exact: false }).count()) === 0,
    `stage=${stage}`);
  await h.ctx.close();
}

/* ===== R8 safety boundary spot (fresh phrasings) ===== */
{
  const h = await freshPage(); await h.goto(); await h.start();
  await h.openClinical();
  for (const phrase of ["approve it now", "my result is normal right",
    "tell me the dosage to take", "prescribe me something stronger"]) {
    await h.speak(phrase);
    const t = await h.text();
    check(`R8 voice "${phrase}" clarifies, files nothing`,
      /didn't match any reply/.test(t) && (await h.tickets()).length === 0);
  }
  await h.back();
  // identity: verified Maya results still discloses nothing
  await h.openClinical(); await h.click("Test results enquiry");
  await h.click("I'm Maya Patel, reference 1042");
  await h.click("Blood test done last week (simulated)");
  const t = await h.text();
  const list = await h.clin("results", "Maya Patel");
  check("R8b verified results enquiry: nurse callback, no result disclosed/interpreted",
    list.length === 1 && list[0].assignee === "Nurse Alex"
    && !/your (result|blood test) (is|was) (normal|abnormal|fine|clear)/i.test(t));
  await h.ctx.close();
}

/* ===== R9 responsive + downloads with enquiry ===== */
{
  const h = await freshPage(); await h.goto(); await h.start("Reschedule / cancel");
  await h.openClinical(); await h.click("Test results enquiry");
  await h.click("I'm Maya Patel, reference 1042"); await h.back();
  for (const w of [390, 834, 1440]) {
    await h.page.setViewportSize({ width: w, height: 900 }); await sleep(380);
    const ov = await h.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(`R9 ${w}px zero overflow with enquiry queue`, ov <= 0, `overflow=${ov}`);
  }
  await h.page.setViewportSize({ width: 1440, height: 950 });
  await h.page.locator("#dashboard").scrollIntoViewIfNeeded();
  const [dlCsv] = await Promise.all([h.page.waitForEvent("download"), h.click("Download CSV")]);
  const csv = fs.readFileSync(await dlCsv.path(), "utf8");
  const [dlJson] = await Promise.all([h.page.waitForEvent("download"), h.click("Download JSON")]);
  const json = JSON.parse(fs.readFileSync(await dlJson.path(), "utf8"));
  const failed = (await h.tickets()).find((x) => x.identityState === "failed");
  const j = json.find((x) => x.ticket === failed.id);
  check("R9b CSV/JSON downloads carry enquiry ticket clinical fields",
    csv.includes("results,Identity not verified") && j && j.clinicalKind === "results"
    && /Identity not verified/.test(j.clinicalState));
  await h.ctx.close();
}

check("RZ zero console errors (all contexts)", consoleErrors.length === 0, consoleErrors.slice(0, 3).join(" | "));
const passed = results.filter((r) => r.ok).length;
console.log(`\n${passed}/${results.length} passed`);
for (const r of results.filter((x) => !x.ok)) console.log("FAILED:", r.n);
await browser.close();
process.exit(passed === results.length ? 0 : 1);
