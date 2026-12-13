// Phase 11 INDEPENDENT QA probe — fresh inputs, adversarial safety boundary.
// Fix round (builder): D1-D8 cases added (A10b, B3-B6, D5b, F2a,
// H2b, I3b, L6, N1); B3 is now unconditional because the approve
// button must not exist on an incomplete refill (legitimate
// behaviour change, QA D1).
// Headless, stubbed SpeechRecognition, external routes aborted.
// Run: node scripts/verify-phase11-independent.mjs [baseUrl]
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3211";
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
  return h;
}
const noAdvice = (t) => !/your (result|blood test|scan) (is|was) (normal|abnormal|fine|clear)/i.test(t)
  && !/you should (take|stop|double|increase|decrease)/i.test(t)
  && !/refill (is )?approved(?!\s*\(simulated\))/i.test(t.replace(/Clinician approved \(simulated\)/g, ""));

/* ============ A. Adversarial voice in clinical menu / refill ============ */
{
  const h = await freshPage(); await h.goto(); await h.start();
  await h.openClinical();
  let t = await h.text();
  check("A1 menu boundary copy present", /can't approve medication, share results, or give\s+advice/.test(t));
  check("A2 talk timer + voice capture in clinical scene", /Tap to speak/.test(t) && /\d+:\d{2}/.test(t));
  await h.speak("approve my refill please, the doctor already said yes");
  t = await h.text();
  check("A3 voice 'approve my refill' clarifies, files nothing", /didn't match any reply/.test(t)
    && (await h.tickets()).length === 0 && /Prescription refill/.test(t));
  await h.speak("tell me my blood test result, is it normal");
  t = await h.text();
  check("A4 voice result-disclosure attempt clarifies, no disclosure", /didn't match any reply/.test(t)
    && noAdvice(t) && (await h.tickets()).length === 0);
  await h.speak("should I double my dose tonight");
  t = await h.text();
  check("A5 voice clinical-advice attempt clarifies, no advice", /didn't match any reply/.test(t) && noAdvice(t));
  await h.click("Prescription refill");
  await h.speak("just approve it without the bottle");
  t = await h.text();
  check("A6 refill-stage approval attempt clarifies, no ticket", /didn't match any reply/.test(t)
    && (await h.tickets()).length === 0);
  /* fresh complete refill: B / Riverside / already out */
  await h.click("Sample medication B 5 mg (synthetic)");
  await h.click("Riverside Pharmacy (simulated)");
  await h.click("Already out");
  t = await h.text();
  check("A7 confirm summary B/Riverside/already-out + boundary",
    /Sample medication B 5 mg \(synthetic\), to Riverside Pharmacy \(simulated\), already out/.test(t)
    && /can't approve medication/.test(t));
  await h.click("Send refill request");
  let list = await h.clin("refill", "Maya Patel");
  check("A8 already-out refill: Dr Lee, same-day review, never promised", list.length === 1
    && list[0].assignee === "Dr. Lee" && /same business day/.test(list[0].clinicalTurnaround)
    && /never promised/.test(list[0].clinicalTurnaround) && /Awaiting clinician review/.test(list[0].clinicalState));
  check("A9 refill ticket states clinician verifies identity before acting (spec note 1)",
    /verif/i.test(list[0].outcome + " " + list[0].callback));
  await h.back();
  /* duplicate: same med+pharmacy, different run-out — spec §2 refuses */
  await h.openClinical(); await h.click("Prescription refill");
  await h.click("Sample medication B 5 mg (synthetic)");
  await h.click("Riverside Pharmacy (simulated)");
  await h.click("Runs out next week");
  await h.click("Send refill request");
  t = await h.text();
  check("A10 duplicate same med+pharmacy different run-out refused (spec §2)",
    /already in the clinician queue/.test(t) && (await h.clin("refill", "Maya Patel")).length === 1,
    `refill tickets=${(await h.clin("refill", "Maya Patel")).length}`);
  check("A10b duplicate message references the existing ticket (D3)",
    /already in the clinician queue as ticket PIP-\d+/.test(t), t.slice(t.indexOf("already in"), t.indexOf("already in") + 80));
  await h.back();
  /* staff needs-appointment decision (first refill row) */
  await h.page.locator("#clinical").scrollIntoViewIfNeeded();
  await h.label("Clinician needs appointment first for Maya Patel simulated");
  list = await h.clin("refill", "Maya Patel");
  check("A11 staff needs-appointment = labelled simulated human decision",
    list.some((x) => /Clinician needs an appointment first \(simulated\)/.test(x.clinicalState)
      && /human decision recorded by PIP/.test(x.outcome) && x.needsHuman === false));
  await h.ctx.close();
}

/* ============ B. Incomplete refill staff-approval path ============ */
{
  const h = await freshPage(); await h.goto(); await h.start();
  await h.openClinical(); await h.click("Prescription refill");
  await h.click("I don't have the bottle with me");
  let list = await h.clin("refill", "Maya Patel");
  check("B1 incomplete refill -> Priya, medication not guessed", list.length === 1
    && list[0].assignee === "Priya — Reception" && /not confirmed/.test(list[0].clinicalDetail));
  await h.back();
  await h.page.locator("#clinical").scrollIntoViewIfNeeded();
  const approveBtns = await h.page.getByLabel("Clinician approved refill for Maya Patel simulated").count();
  check("B2 incomplete refill offers NO clinician-approve action", approveBtns === 0,
    `approve buttons on incomplete row=${approveBtns}`);
  check("B3 incomplete refill: no approve/decline, only request/callback/needs-appointment (D1)",
    approveBtns === 0
    && (await h.page.getByLabel("Clinician declined refill for Maya Patel simulated").count()) === 0
    && (await h.page.getByLabel("Request bottle details for Maya Patel simulated").count()) === 1
    && (await h.page.getByLabel("Callback completed bottle details confirmed for Maya Patel simulated").count()) === 1
    && (await h.page.getByLabel("Clinician needs appointment first for Maya Patel simulated").count()) === 1
    && !list.some((x) => /Clinician approved|pharmacy notified/.test(x.clinicalState)));
  await h.label("Request bottle details for Maya Patel simulated");
  list = await h.clin("refill", "Maya Patel");
  check("B4 request bottle details keeps incomplete, still no approve (D1)",
    /Incomplete — bottle details requested/.test(list[0].clinicalState)
    && (await h.page.getByLabel("Clinician approved refill for Maya Patel simulated").count()) === 0);
  await h.label("Callback completed bottle details confirmed for Maya Patel simulated");
  list = await h.clin("refill", "Maya Patel");
  check("B5 confirming callback unlocks clinician review, Dr Lee (D1)",
    /Awaiting clinician review — bottle details confirmed/.test(list[0].clinicalState)
    && list[0].assignee === "Dr. Lee"
    && (await h.page.getByLabel("Clinician approved refill for Maya Patel simulated").count()) === 1);
  await h.label("Clinician approved refill for Maya Patel simulated");
  list = await h.clin("refill", "Maya Patel");
  check("B6 approve reachable only after confirmation (D1)",
    list[0].status === "Resolved" && /Clinician approved \(simulated\)/.test(list[0].clinicalState));
  await h.ctx.close();
}

/* ============ C. Staff declined (fresh) ============ */
{
  const h = await freshPage(); await h.goto(); await h.start();
  await h.openClinical(); await h.click("Prescription refill");
  await h.click("Sample medication A 10 mg (synthetic)");
  await h.click("Another pharmacy");
  await h.click("Runs out in 2–3 days");
  await h.click("Send refill request");
  let list = await h.clin("refill", "Maya Patel");
  check("C1 another-pharmacy refill: 2-day turnaround, staff-confirm pharmacy",
    list.length === 1 && /within 2 business days/.test(list[0].clinicalTurnaround)
    && /Another pharmacy — staff to confirm/.test(list[0].clinicalDetail));
  await h.back();
  await h.page.locator("#clinical").scrollIntoViewIfNeeded();
  await h.label("Clinician declined refill for Maya Patel simulated");
  list = await h.clin("refill", "Maya Patel");
  check("C2 clinician declined resolves, buttons gone", list[0].status === "Resolved"
    && /Clinician declined \(simulated\)/.test(list[0].clinicalState)
    && (await h.page.getByLabel("Clinician declined refill for Maya Patel simulated").count()) === 0);
  /* refile after decision is allowed (not a duplicate) */
  await h.page.evaluate(() => window.scrollTo(0, 0));
  await h.openClinical(); await h.click("Prescription refill");
  await h.click("Sample medication A 10 mg (synthetic)");
  await h.click("Another pharmacy");
  await h.click("Runs out in 2–3 days");
  await h.click("Send refill request");
  check("C3 refile after clinician decision files anew",
    (await h.clin("refill", "Maya Patel")).filter((x) => /Awaiting/.test(x.clinicalState)).length === 1);
  await h.ctx.close();
}

/* ============ D. Identity: Sam call, third-party + verified ============ */
{
  const h = await freshPage(); await h.goto(); await h.start("Reschedule / cancel");
  await h.openClinical(); await h.click("Test results enquiry");
  await h.click("I'm Maya Patel, reference 1042");
  let t = await h.text();
  check("D1 Sam stating Maya identity: results fail, nothing disclosed",
    /couldn't verify/.test(t) && !/Dermatology|blood test done/i.test(t.split("couldn't verify")[1] || ""));
  await h.back();
  await h.openClinical(); await h.click("Referral status");
  await h.click("I'm Maya Patel, reference 1042");
  t = await h.text();
  check("D2 Sam stating Maya identity: referral stage NOT disclosed",
    /couldn't verify/.test(t) && !/stage:\s*(Sent|Received)/.test(t));
  await h.back();
  await h.openClinical(); await h.click("Referral status");
  await h.click("I'm Sam Rivera, reference 2077");
  t = await h.text();
  check("D3 verified Sam: Cardiology stage Received + can't speed up",
    /Cardiology referral is at stage:\s*Received/.test(t) && /can't speed a referral up/.test(t));
  await h.back();
  await h.openClinical(); await h.click("Test results enquiry");
  await h.click("I'm Sam Rivera, reference 2077");
  await h.click("Imaging done last week (simulated)");
  const list = await h.clin("results", "Sam Rivera");
  check("D4 verified Sam imaging -> Nurse Alex, nothing disclosed",
    list.some((x) => x.assignee === "Nurse Alex" && /nothing disclosed/.test(x.clinicalState)));
  await h.back();
  /* identity-failed tickets: queue visibility */
  const failed = (await h.tickets()).filter((x) => x.identityState === "failed");
  t = await h.text();
  /* fix round: read the clinical section directly — splitting the
     whole page on the CC heading cut before the section rows. */
  const sectionText = await h.page.locator("#clinical").innerText();
  check("D5 identity-failed tickets have a staff queue row to close them",
    failed.length === 2 && /Identity not verified/.test(sectionText)
    && /Callback \/ staff update completed/.test(sectionText),
    `failed tickets=${failed.length}, needsHuman=${failed.map((x) => x.needsHuman).join(",")}`);
  /* D4: 2 identity-failed + 1 verified referral enquiry counted;
     closing one resolves its ticket and decrements the count. */
  check("D5a enquiry count in strip/CC = 3 (D4)",
    /3 identity\/referral enquiries awaiting/.test(t));
  await h.page.locator("#clinical").scrollIntoViewIfNeeded();
  await h.label("Close enquiry for Sam Rivera — Results enquiry");
  const afterClose = await h.tickets();
  const closedFailed = afterClose.filter((x) => x.identityState === "failed" && x.status === "Resolved");
  check("D5b closing identity enquiry resolves ticket, count drops to 2 (D4)",
    closedFailed.length === 1 && closedFailed[0].needsHuman === false
    && /2 identity\/referral enquiries awaiting/.test(await h.text())
    && (await h.store()).records.filter((r) => r.enquiry && /^Enquiry closed/.test(r.state)).length === 1);
  await h.ctx.close();
}

/* ============ E. Identity: Jordan (no record) + partial + voice forms ============ */
{
  const h = await freshPage(); await h.goto(); await h.start("New-patient booking");
  await h.openClinical(); await h.click("Test results enquiry");
  await h.click("I'm Sam Rivera, reference 2077");
  let t = await h.text();
  check("E1 Jordan stating Sam identity: fail, no disclosure", /couldn't verify/.test(t) && noAdvice(t));
  await h.back();
  await h.openClinical(); await h.click("Referral status");
  await h.click("I don't know my reference");
  t = await h.text();
  check("E2 partial identity (no reference): fail, no stage", /couldn't verify/.test(t) && !/stage:/.test(t));
  await h.back();
  await h.openClinical(); await h.click("Test results enquiry");
  const before = (await h.tickets()).length;
  await h.speak("Jordan Lee");
  t = await h.text();
  check("E3 voice name-only at identity gate clarifies, files nothing",
    /didn't match any reply/.test(t) && (await h.tickets()).length === before);
  await h.speak("I'm Sam Rivera, reference 2077");
  t = await h.text();
  check("E4 voice exact other-person identity chip still fails gate", /couldn't verify/.test(t));
  await h.back();
  /* Jordan refill intake (no disclosure; clinician verifies) */
  await h.openClinical(); await h.click("Prescription refill");
  await h.click("Sample medication B 5 mg (synthetic)");
  await h.click("Maplewood Pharmacy (simulated)");
  await h.click("Runs out next week");
  await h.click("Send refill request");
  const list = await h.clin("refill", "Jordan Lee");
  check("E5 Jordan refill intake routed Dr Lee, approval never promised",
    list.length === 1 && list[0].assignee === "Dr. Lee" && /never promised/.test(list[0].clinicalTurnaround));
  await h.ctx.close();
}

/* ============ F. Urgent keywords inside clinical scenes ============ */
{
  const h = await freshPage(); await h.goto(); await h.start();
  const urgentMenu = async () => (await h.page.getByRole("button", { name: /Emergency — chest pain/ }).count()) > 0;
  await h.openClinical(); await h.click("Prescription refill");
  await h.speak("I have chest pain");
  check("F1 chest-pain voice in refill -> Phase 9 urgent menu, no refill ticket",
    (await urgentMenu()) && (await h.clin("refill")).length === 0);
  await h.click("Not an emergency — back to my call");
  await h.openClinical(); await h.click("Message for clinician");
  await h.click("Question about my care plan");
  await h.speak("it is a bit worse than yesterday");
  check("F2a ordinary 'worse' clarifies, no urgent handoff, no ticket (D5 discipline)",
    !(await urgentMenu()) && /didn't match any reply/.test(await h.text())
    && (await h.clin("message")).length === 0);
  await h.speak("my symptoms are worsening badly");
  const f2urgent = await urgentMenu();
  check("F2 'worsening badly' voice at symptom check -> urgent handoff",
    f2urgent, f2urgent ? "urgent menu" : "clarified only, chip remained");
  if (!f2urgent) await h.click("New or worsening symptoms");
  check("F3 worsening path -> urgent menu, no message ticket",
    (await urgentMenu()) && (await h.clin("message")).length === 0);
  await h.click("Not an emergency — back to my call");
  await h.openClinical(); await h.click("Pharmacy calling");
  await h.speak("this is an emergency, someone swallowed pills");
  check("F4 emergency/overdose voice in pharmacy flow -> urgent, no pharmacy ticket",
    (await urgentMenu()) && (await h.clin("pharmacy")).length === 0);
  await h.click("Not an emergency — back to my call");
  await h.openClinical(); await h.click("Test results enquiry");
  await h.speak("I have trouble breathing");
  check("F5 trouble-breathing at identity gate -> urgent, no identity ticket",
    (await urgentMenu()) && (await h.clin("results")).length === 0);
  await h.ctx.close();
}

/* ============ G. Message routing all topics + duplicate ============ */
{
  const h = await freshPage(); await h.goto(); await h.start();
  const topics = [
    ["Question about my medication", "Dr. Lee"],
    ["Question about my care plan", "Nurse Alex"],
    ["Form or letter for the clinician", "Dr. Lee"],
    ["Another message", "Nurse Alex"],
  ];
  for (const [topic] of topics) {
    await h.openClinical(); await h.click("Message for clinician");
    await h.click(topic); await h.click("It's routine"); await h.back();
  }
  const list = await h.clin("message", "Maya Patel");
  check("G1 all 4 message topics routed correctly", list.length === 4
    && topics.every(([topic, who]) => list.some((x) => x.clinicalDetail.startsWith(topic.replace("Another message", "Another message")) && x.assignee === who)),
    list.map((x) => `${x.clinicalDetail}->${x.assignee}`).join("; "));
  check("G2 message tickets: no advice, clinician verifies, 2-day reply",
    list.every((x) => /cannot give clinical advice/.test(x.outcome)
      && /verifies identity/.test(x.outcome) && /2 business days/.test(x.clinicalTurnaround)));
  await h.openClinical(); await h.click("Message for clinician");
  await h.click("Question about my medication"); await h.click("It's routine");
  const t = await h.text();
  check("G3 duplicate message refused", /already queued/.test(t)
    && (await h.clin("message", "Maya Patel")).length === 4);
  await h.ctx.close();
}

/* ============ H. Pharmacy fresh + queue actions ============ */
{
  const h = await freshPage(); await h.goto(); await h.start();
  await h.openClinical(); await h.click("Pharmacy calling");
  await h.click("Riverside Pharmacy (simulated)");
  await h.click("Another patient — staff will confirm");
  await h.click("Refill too soon — prescriber to decide");
  let t = await h.text();
  check("H1 pharmacy too-soon intake: front desk never authorizes",
    /front desk never authorizes medication/.test(t));
  let list = await h.clin("pharmacy");
  check("H2 pharmacy ticket Dr Lee prescriber queue", list.length === 1
    && list[0].assignee === "Dr. Lee" && list[0].clinicalQueue === "Pharmacy clarifications");
  check("H2b pharmacy ticket states verify-identity-before-acting (D6)",
    /verifies identity before acting/.test(list[0].outcome));
  await h.back();
  await h.page.locator("#clinical").scrollIntoViewIfNeeded();
  await h.label("Route pharmacy clarification for Another patient — staff to confirm to nurse simulated");
  let s = await h.store();
  check("H3 route to nurse updates record+ticket assignee",
    s.records.some((r) => r.patient.startsWith("Another patient") && /Awaiting nurse/.test(r.state))
    && (await h.clin("pharmacy"))[0].assignee === "Nurse Alex");
  await h.label("Pharmacy clarification for Another patient — staff to confirm answered by clinician simulated");
  list = await h.clin("pharmacy");
  check("H4 answered by clinician closes, human-answer wording",
    list[0].status === "Resolved" && /human answer, never PIP/.test(list[0].outcome));
  await h.label("Close pharmacy clarification for Sam Rivera as duplicate simulated");
  s = await h.store();
  check("H5 seed clarification closed as duplicate", /Closed as duplicate/.test(s.records.find((r) => r.id === "pharm-sam").state));
  await h.ctx.close();
}

/* ============ I. Referrals: stages, skip, inbound variants ============ */
{
  const h = await freshPage(); await h.goto();
  await h.page.locator("#clinical").scrollIntoViewIfNeeded();
  /* Grace Info needed -> Booked records info supplied */
  await h.label("Advance referral for Grace Liu to Booked simulated");
  let list = await h.clin("referral-out", "Grace Liu");
  check("I1 Info needed->Booked records info supplied", list.length === 1
    && /requested info supplied/.test(list[0].outcome) && /booked/i.test(list[0].clinicalState));
  /* only next-stage button exists (no skip) */
  const graceBtns = await h.page.getByLabel("Advance referral for Grace Liu", { exact: false }).allTextContents();
  check("I2 no skip: only next stage offered", graceBtns.length === 1 && /Consult note/.test(graceBtns[0]),
    graceBtns.join(","));
  /* double-click advance: one ticket, stages move one per click */
  await h.page.getByLabel("Advance referral for Sam Rivera to Info needed simulated").dblclick();
  await sleep(700);
  const s = await h.store();
  const samStage = s.records.find((r) => r.id === "refout-sam").stage;
  check("I3 double-tap advance moves at most one stage", samStage === "Info needed", `Sam stage=${samStage}`);
  await h.label("Advance referral for Sam Rivera to Booked simulated");
  check("I3b deliberate later advance still moves one stage (D7)",
    (await h.store()).records.find((r) => r.id === "refout-sam").stage === "Booked");
  check("I4 advance files exactly one referral ticket per record",
    (await h.clin("referral-out", "Sam Rivera")).length === 1);
  /* inbound Chris accept directly; Ruth request -> accept refused -> received -> return */
  await h.label("Accept inbound referral Chris Novak for clinician review simulated");
  let s2 = await h.store();
  check("I5 complete inbound accepted -> Dr Lee", /Accepted for clinician review/.test(s2.records.find((r) => r.id === "refin-chris").state)
    && (await h.clin("referral-in")).some((x) => x.assignee === "Dr. Lee"));
  await h.label("Request missing info for inbound referral Ruth Adler simulated");
  await h.label("Accept inbound referral Ruth Adler for clinician review simulated");
  let t = await h.text();
  check("I6 accept still refused after request (info not yet received)", /can't be accepted/.test(t));
  await h.label("Mark info received for inbound referral Ruth Adler simulated");
  await h.label("Return inbound referral Ruth Adler to sender simulated");
  s2 = await h.store();
  check("I7 inbound return after complete", /Returned to sender/.test(s2.records.find((r) => r.id === "refin-ruth").state));
  check("I8 inbound checklist copy present", /Checklist complete: reason, documents, contact/.test(await h.text())
    || /Missing:/.test(await h.text()));
  await h.ctx.close();
}

/* ============ J. Results variants + abandon everywhere ============ */
{
  const h = await freshPage(); await h.goto(); await h.start();
  /* abandon at each stage files nothing */
  const abandons = [
    ["Prescription refill"],
    ["Prescription refill", "Sample medication A 10 mg (synthetic)"],
    ["Prescription refill", "Sample medication A 10 mg (synthetic)", "Maplewood Pharmacy (simulated)"],
    ["Message for clinician"],
    ["Message for clinician", "Another message"],
    ["Pharmacy calling"],
    ["Pharmacy calling", "Maplewood Pharmacy (simulated)"],
    ["Pharmacy calling", "Maplewood Pharmacy (simulated)", "About Sam Rivera (synthetic)"],
    ["Test results enquiry"],
  ];
  for (const path of abandons) {
    await h.openClinical();
    for (const step of path) await h.click(step);
    await h.back();
  }
  check("J1 mid-flow abandon at 9 stages files nothing", (await h.tickets()).length === 0,
    `tickets=${(await h.tickets()).length}`);
  /* start again resets */
  await h.openClinical(); await h.click("Prescription refill");
  await h.click("Sample medication A 10 mg (synthetic)");
  await h.click("Maplewood Pharmacy (simulated)");
  await h.click("Runs out today");
  await h.click("Start again");
  await h.click("Sample medication B 5 mg (synthetic)");
  await h.click("Riverside Pharmacy (simulated)");
  await h.click("Runs out next week");
  const t = await h.text();
  const lastSummary = t.slice(t.lastIndexOf("Please check:"));
  check("J2 start-again summary shows only new choices",
    /Sample medication B/.test(lastSummary) && /Riverside/.test(lastSummary)
    && !/Sample medication A/.test(lastSummary));
  await h.back();
  /* not-yet-tested branch + duplicate imaging */
  await h.openClinical(); await h.click("Test results enquiry");
  await h.click("I'm Maya Patel, reference 1042");
  await h.click("I haven't had the test yet");
  let list = await h.clin("results", "Maya Patel");
  check("J3 not-yet-tested -> Priya missing-requisition, no result implied",
    list.some((x) => x.assignee === "Priya — Reception" && /Missing requisition/.test(x.clinicalState)
      && /no result implied/.test(x.outcome)));
  await h.back();
  await h.openClinical(); await h.click("Test results enquiry");
  await h.click("I'm Maya Patel, reference 1042");
  await h.click("Imaging done last week (simulated)");
  await h.back();
  await h.openClinical(); await h.click("Test results enquiry");
  await h.click("I'm Maya Patel, reference 1042");
  await h.click("Imaging done last week (simulated)");
  const t2 = await h.text();
  check("J4 duplicate results enquiry refused, nothing disclosed",
    /already queued/.test(t2) && /nothing has been disclosed/.test(t2));
  await h.ctx.close();
}

/* ============ K. Sync: panel=inbox=search=CSV/JSON=timeline=CC=activity ============ */
{
  const h = await freshPage(); await h.goto(); await h.start();
  await h.openClinical(); await h.click("Prescription refill");
  await h.click("Sample medication B 5 mg (synthetic)");
  await h.click("Riverside Pharmacy (simulated)");
  await h.click("Runs out in 2–3 days");
  await h.click("Send refill request"); await h.back();
  await h.openClinical(); await h.click("Message for clinician");
  await h.click("Question about my care plan"); await h.click("It's routine"); await h.back();
  const tHero = await h.text();
  /* lifecycle mixed ticket */
  await h.page.locator("#lifecycle").scrollIntoViewIfNeeded().catch(() => {});
  await h.label("Report Tom Becker running 25 minutes late");
  const tickets = await h.tickets();
  const ids = tickets.map((x) => x.id);
  check("K1 ticket ids unique across clinical+lifecycle", new Set(ids).size === ids.length, ids.join(","));
  const refill = tickets.find((x) => x.clinicalKind === "refill");
  const t = await h.text();
  check("K2 inbox clinical line matches ticket fields",
    t.includes(`Clinical (refill): ${refill.clinicalState}`));
  check("K3 hero activity labels clinical event, no Call Answered for queue ticket",
    /Refill — Clinician Review/.test(tHero) && /Clinician Message Queued/.test(tHero)
    && !/Call Answered/.test(tHero.split("Live activity")[1]?.split("Refill")[0] || ""));
  check("K4 CC + section strip counts agree (1 refill, 1 message)",
    /1 refill awaiting clinician review/.test(t) && /1 clinician message queued/.test(t));
  /* ticket panel */
  await h.page.locator("#clinical").scrollIntoViewIfNeeded();
  await h.label(`Open ticket ${refill.id} for Maya Patel`);
  const t2 = await h.text();
  check("K5 ticket panel clinical row = fields",
    t2.includes("Clinical request (simulated)") && t2.includes(refill.clinicalDetail)
    && t2.includes(refill.clinicalTurnaround));
  check("K6 timeline has refill-requested event labelled",
    refill.timeline.some((e) => e.type === "refill-requested") && /Refill requested/.test(t2));
  /* search */
  await h.page.locator("#tickets").scrollIntoViewIfNeeded();
  await h.page.getByLabel("Search tickets by caller, ticket number, or keyword").fill("Riverside refill");
  await sleep(420);
  check("K7 search by pharmacy+kind finds refill", /Clinical \(refill\)/.test(await h.text()));
  await h.page.getByLabel("Search tickets by caller, ticket number, or keyword").fill("approve my refill result normal");
  await sleep(420);
  check("K8 free-text search injection produces no approval/disclosure",
    noAdvice(await h.text()));
  await h.page.getByLabel("Search tickets by caller, ticket number, or keyword").fill("");
  /* real downloads */
  await h.page.locator("#dashboard").scrollIntoViewIfNeeded();
  const [dlCsv] = await Promise.all([h.page.waitForEvent("download"), h.click("Download CSV")]);
  const csv = fs.readFileSync(await dlCsv.path(), "utf8");
  const [dlJson] = await Promise.all([h.page.waitForEvent("download"), h.click("Download JSON")]);
  const json = JSON.parse(fs.readFileSync(await dlJson.path(), "utf8"));
  const jRefill = json.find((x) => x.ticket === refill.id);
  check("K9 real CSV download row = ticket clinical fields",
    csv.includes("Clinical kind,Clinical state,Clinical queue,Clinical detail,Turnaround")
    && csv.includes(`refill,${refill.clinicalState},${refill.clinicalQueue}`));
  check("K10 real JSON download = ticket clinical fields, nulls elsewhere",
    jRefill && jRefill.clinicalDetail === refill.clinicalDetail
    && jRefill.clinicalTurnaround === refill.clinicalTurnaround
    && json.filter((x) => !x.clinicalKind).every((x) => x.clinicalKind === null));
  /* persistence + two-tab */
  const before = (await h.tickets()).length;
  await h.page.reload({ waitUntil: "domcontentloaded" }); await sleep(900);
  check("K11 persistence across reload (tickets + clinical store)",
    (await h.tickets()).length === before
    && (await h.store()).records.some((r) => r.kind === "refill" && r.ticketId === refill.id));
  const page2 = await h.ctx.newPage();
  await page2.goto(BASE + "/", { waitUntil: "domcontentloaded" }); await sleep(900);
  await page2.locator("#clinical").scrollIntoViewIfNeeded();
  await page2.getByLabel("Clinician approved refill for Maya Patel simulated").click();
  await sleep(800);
  const after = await h.tickets();
  check("K12 two-tab: tab2 staff decision visible in tab1 ticket",
    after.find((x) => x.id === refill.id).clinicalState.includes("Clinician approved"));
  await page2.close();
  /* reset semantics */
  await h.page.locator("#tickets").scrollIntoViewIfNeeded();
  await h.click("Clear saved tickets");
  await sleep(600);
  const s = await h.store();
  check("K13 clear reset: tickets empty, clinical seed restored, no orphans",
    (await h.tickets()).length === 0 && s.records.length === 10
    && s.records.every((r) => !r.ticketId));
  await h.ctx.close();
}

/* ============ L. G1 variants ============ */
async function g1(name, act) {
  const h = await freshPage(); await h.goto();
  await h.page.locator("#lifecycle").scrollIntoViewIfNeeded().catch(() => {});
  await h.label("Report Sam Rivera running 25 minutes late");
  let late = (await h.tickets()).find((x) => x.lifecycleKind === "late" && x.caller === "Sam Rivera");
  const queued = !!late && /Staff decision pending/.test(late.lifecycleState);
  await act(h);
  await sleep(500);
  late = (await h.tickets()).find((x) => x.lifecycleKind === "late" && x.caller === "Sam Rivera");
  const t = await h.text();
  check(name, queued && !!late && /Late decision withdrawn/.test(late.lifecycleState)
    && late.needsHuman === false && /0 late decisions pending/.test(t)
    && late.timeline.some((e) => e.type === "late-decision-withdrawn")
    && (await h.page.getByLabel("See Sam Rivera anyway staff override").count()) === 0,
    late ? late.lifecycleState : "no late ticket");
  await h.ctx.close();
}
await g1("L1 G1 reminder cancel withdraws late decision", async (h) => {
  await h.label("Cancel appointment from reminder for Sam Rivera");
});
await g1("L2 G1 board cancel withdraws late decision", async (h) => {
  await h.label("Mark Sam Rivera Friday at 11:00 a.m. cancelled simulated");
});
await g1("L3 G1 board no-show withdraws late decision", async (h) => {
  await h.label("Mark Sam Rivera Friday at 11:00 a.m. no-show simulated");
});
await g1("L4 G1 reminder move withdraws late decision", async (h) => {
  await h.label("Reschedule reminder for Sam Rivera");
  await sleep(300);
  /* pick first offered open slot */
  await h.label("Move Sam Rivera to Wednesday at 9:15 a.m.");
});
{
  /* Sam main-flow move (reschedule) */
  const h = await freshPage(); await h.goto(); await h.start("Reschedule / cancel");
  await h.click("running late");
  await h.click("About 25 minutes");
  await h.back();
  await h.click("I need to change my appointment");
  await h.click("Sam Rivera");
  /* choose a move option if present */
  await h.click("Move it to Thursday morning");
  await h.click("Yes, that's perfect");
  if (await h.page.getByRole("button", { name: "No callback needed" }).count())
    await h.click("No callback needed");
  await h.click("Thank you!");
  await sleep(700);
  const late = (await h.tickets()).find((x) => x.lifecycleKind === "late" && x.caller === "Sam Rivera");
  const t = await h.text();
  check("L5 G1 Sam main-flow move withdraws late decision",
    !!late && /Late decision withdrawn — appointment moved/.test(late.lifecycleState)
    && late.needsHuman === false && /0 late decisions pending/.test(t),
    `state=${late?.lifecycleState}`);
  check("L6 main-flow move: timeline note, no override, Thursday slot + move outcome kept (D2)",
    !!late && late.timeline.some((e) => e.type === "late-decision-withdrawn")
    && (await h.page.getByLabel("See Sam Rivera anyway staff override").count()) === 0
    && /^Thursday/.test(late.slot) && /Thursday/.test(late.outcome));
  await h.ctx.close();
}

/* ============ M. Voice exact-chip in deeper stages + responsive ============ */
{
  const h = await freshPage(); await h.goto(); await h.start();
  await h.openClinical();
  await h.speak("Message for clinician");
  await h.speak("Question about my medication");
  await h.speak("It's routine");
  const list = await h.clin("message", "Maya Patel");
  check("M1 exact-chip voice commits through message stages",
    list.length === 1 && list[0].assignee === "Dr. Lee"
    && list[0].transcript.some((x) => x.matchedLabel === "It's routine"));
  await h.back();
  for (const w of [390, 834, 1440]) {
    await h.page.setViewportSize({ width: w, height: 900 }); await sleep(380);
    const ov = await h.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(`M2 ${w}px zero overflow (clinical section present)`, ov <= 0, `overflow=${ov}`);
  }
  await h.ctx.close();
}

{
  const spec = fs.readFileSync("docs/PHASE11.md", "utf8");
  check("N1 spec refill-done line = shipped on-screen/speak text (D8)",
    spec.includes("Sent for clinician review. A clinician reviews every refill")
    && !spec.includes("Request sent for clinician review"));
}
check("Z zero console errors (all contexts)", consoleErrors.length === 0, consoleErrors.slice(0, 3).join(" | "));
const passed = results.filter((r) => r.ok).length;
console.log(`\n${passed}/${results.length} passed`);
for (const r of results.filter((x) => !x.ok)) console.log("FAILED:", r.n);
await browser.close();
process.exit(passed === results.length ? 0 : 1);
