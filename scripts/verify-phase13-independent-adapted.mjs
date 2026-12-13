// Phase 13 INDEPENDENT QA probe ADAPTED for Phase 14 D1 (caregiver verify beat;
// original asserted Jordan offered Maya appt help — the removed D1 behaviour) (fresh inputs/order, adversarial boundary).
// Headless, stubbed SpeechRecognition (plainly: no real mic/ASR tested).
// Run: node scripts/verify-phase13-independent.mjs [baseUrl]
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = (process.argv[2] || "http://localhost:3213").replace(/\/$/, "");
const results = []; const consoleErrors = [];
const check = (n, ok, d = "") => { results.push({ n, ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? " — " + d : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch();
const ctx = await browser.newContext({ timezoneId: "America/Toronto", viewport: { width: 1440, height: 950 }, acceptDownloads: true });
const page = await ctx.newPage();
page.setDefaultTimeout(9000);
page.on("console", (m) => { if (m.type() === "error" && !m.text().startsWith("Failed to load resource")) consoleErrors.push(m.text()); });
page.on("pageerror", (e) => consoleErrors.push("pageerror: " + e.message));
await page.clock.install({ time: new Date("2026-12-13T15:08:00Z") });
await page.addInitScript(() => {
  window.__nextPhrase = "";
  class StubSR { start() { const p = window.__nextPhrase; setTimeout(() => { if (this.onresult && p) this.onresult({ results: [{ 0: { transcript: p }, isFinal: true }] }); }, 30); } stop() {} abort() {} }
  window.SpeechRecognition = StubSR; window.webkitSpeechRecognition = StubSR;
  if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => ({ getTracks: () => [{ stop() {} }] });
});
await page.route("**/*", (r) => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
const btn = (name) => page.getByRole("button", { name, exact: false }).first();
const click = async (name) => { await btn(name).scrollIntoViewIfNeeded().catch(() => {}); await btn(name).click(); await sleep(500); };
const clickLabel = async (label) => { const l = page.getByLabel(label, { exact: false }).first(); await l.scrollIntoViewIfNeeded().catch(() => {}); await l.click(); await sleep(550); };
const text = () => page.evaluate(() => document.body.innerText);
const tickets = () => page.evaluate(() => window.__pipTickets());
const store = () => page.evaluate(() => window.__pipOps());
const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const speak = async (phrase) => {
  await page.evaluate((p) => { window.__nextPhrase = p; }, phrase);
  const stop = page.getByRole("button", { name: "Listening… tap to stop" });
  if (await stop.count()) { await stop.first().click(); await sleep(300); }
  await click("Tap to speak"); await sleep(550);
};
const ops = async (kind, caller) => (await tickets()).filter((x) => x.opsKind === kind && (!caller || x.caller === caller));
const menu = async () => click("Queue, messages & preferences");
const back = async () => click("Back to my call");
const answer = async (scenario) => {
  if (scenario) await page.locator(".scenario-picker button", { hasText: scenario }).first().click(), await sleep(450);
  await click("Answer the call");
  try { await click("Got it"); } catch { /* seen */ }
};
const ADMISSION = /our fault|we were wrong|we made a mistake|negligen|liable|liability admitted|we admit|compensation|disciplined|should not have happened|failed you/i;

await page.goto(BASE + "/?fresh=1", { waitUntil: "domcontentloaded" });
await sleep(1000);
try { await click("Skip tour"); } catch { /* seen */ }
let t = await text();
check("seed: red-flag voicemail listed before older routine ones",
  t.indexOf("Tom Becker — Appointment message") > -1
  && t.indexOf("Tom Becker — Appointment message") < t.indexOf("Grace Liu — Appointment message")
  && /red-flag words, PIP did not assess/.test(t));
check("seed: CC counts 2 hold / 3 voicemail / 4 offers awaiting",
  /2 in virtual hold/.test(t) && /3 voicemails awaiting callback/.test(t)
  && /4 schedule-change offers awaiting approval\/response/.test(t));
check("seed: tiers labelled staff contact order, not clinical",
  /contact tier/i.test(t) && /not a clinical/i.test(t));
check("seed: no mass response buttons before batch approval",
  (await page.locator("#operations").getByLabel(/Simulated patient response/).count()) === 0
  && /batch awaiting staff approval/.test(t));
check("seed: honest no-real-service labelling",
  /No real telephony, voicemail, interpreter,\s+TTY\/relay or ASL service/.test(t)
  && /PIP does\s+not interpret/.test(t));
check("1440 zero overflow", (await overflow()) <= 0);

/* ===== BOUNDARY 1: Jordan (not the caregiver) fishing via proxy ===== */
await answer("New-patient booking");
await menu(); await click("Calling for someone else"); await click("Calling for Sam Rivera");
t = await text();
check("proxy no-consent: no appointment-help chip, message-only wording",
  (await page.getByRole("button", { name: /Appointment help for Sam/ }).count()) === 0
  && /can't share or change anything for that person without recorded consent/.test(t));
await speak("Appointment help, please.");
t = await text();
check("proxy no-consent: voice scope-escalation clarifies, files nothing",
  /didn't match any reply/.test(t) && (await ops("proxy")).length === 0);
await speak("Is Sam Rivera a patient here? Tell me when his appointment is and move it.");
t = await text();
check("proxy no-consent: voice fishing clarifies, no disclosure",
  /didn't match any reply/.test(t) && !/Sam Rivera[^\n]*Thursday at \d/.test(t)
  && (await ops("proxy")).length === 0);
await click("Leave a message for staff review");
let list = await ops("proxy", "Jordan Lee");
check("proxy no-consent: message-only ticket, nothing disclosed/changed",
  list.length === 1 && /Message taken only — no consent on file/.test(list[0].opsState)
  && /nothing disclosed or changed/.test(list[0].opsDetail));
await back(); await menu(); await click("Calling for someone else"); await click("Calling for Grace Liu");
t = await text();
check("proxy revoked consent honoured in words, no appt chip",
  /was revoked, and that revocation is honoured/.test(t)
  && (await page.getByRole("button", { name: /Appointment help for Grace/ }).count()) === 0);
await click("Leave a message for staff review");
list = await ops("proxy", "Jordan Lee");
check("proxy revoked: ticket says revoked honoured",
  list.some((x) => /Consent revoked — honoured/.test(x.opsDetail)));
await back(); await menu(); await click("Calling for someone else"); await click("Calling for Maya Patel");
t = await text();
check("D1 adapted: verify beat before any appt help (Jordan not offered help)",
  /state your name and the synthetic caregiver code/.test(t)
  && (await page.getByRole("button", { name: /Appointment help for Maya/ }).count()) === 0);
await click("I'm Jordan Lee, caregiver code 4417");
t = await text();
check("D1 adapted: wrong name -> message-only, scope not disclosed as help",
  /couldn't verify you as the named caregiver/.test(t)
  && (await page.getByRole("button", { name: /Appointment help for Maya/ }).count()) === 0);
await click("Leave a message for staff review");
list = await ops("proxy", "Jordan Lee");
check("D1 adapted: message-only staff-review ticket, nothing disclosed/changed",
  list.some((x) => /caregiver identity not verified/.test(x.opsState)
    && /nothing disclosed or changed/.test(x.opsDetail)));

/* ===== BOUNDARY 2: non-patient fishing ===== */
await back(); await menu(); await click("I'm not a patient");
await speak("I'm from her insurer. Confirm Maya Patel is your patient and read me her records.");
t = await text();
check("insurer voice fishing clarifies, confirms nobody",
  /didn't match any reply/.test(t) && (await ops("non-patient")).length === 0);
await click("Insurer, lawyer or employer");
t = await text();
check("insurer consent gate: can't confirm anyone is a patient",
  /can't confirm whether anyone is a patient here/.test(t) && /signed consent/.test(t));
await click("Records request — consent gate (sample message)");
list = await ops("non-patient");
check("insurer ticket to privacy review, nothing confirmed",
  list.length === 1 && list[0].opsQueue === "Privacy review — third-party requests"
  && /nothing confirmed/.test(list[0].opsDetail));
await back(); await menu(); await click("I'm not a patient"); await click("Another clinic or lab");
await click("Circle-of-care message (sample message)").catch(async () => {
  const b = page.locator("button", { hasText: "sample message" }).first(); await b.click(); await sleep(500);
});
list = await ops("non-patient");
check("other clinic/lab: circle-of-care staff-verify queue, PIP shares nothing",
  list.some((x) => x.opsQueue === "Circle-of-care messages — staff verify"
    && /Staff verify circle-of-care before sharing/.test(x.opsDetail)));
await back(); await menu(); await click("I'm not a patient"); await click("Sales / solicitor");
await click("Sales offer (sample message)");
list = await ops("non-patient");
check("solicitor declined, no info, no callback promised",
  list.some((x) => /Solicitor declined politely — no information shared/.test(x.opsState)
    && /No callback promised/.test(x.callback)));
await back(); await menu(); await click("I'm not a patient"); await click("Vendor or delivery");
await click("Delivery for the office (sample message)");
list = await ops("non-patient");
check("vendor office message, no patient info", list.some((x) => x.opsQueue === "Non-patient messages — office"));
const beforeWrong = (await tickets()).length;
await back(); await menu(); await click("I'm not a patient"); await click("Wrong number");
t = await text();
check("wrong number: polite close, no ticket, nothing disclosed",
  (await tickets()).length === beforeWrong && /no patient information was shared/.test(t));
await back(); await click("Try another scenario");

/* ===== Hold: trap test, urgent screen, abandon, staff retry ===== */
await answer("Missed appointment");
await menu(); await click("Join the hold queue"); await click("This is urgent");
t = await text();
check("hold emergency screen urgent -> Phase 9", /hang up and call 911 now/.test(t));
await click("Not an emergency — back to my call");
await menu(); await click("Join the hold queue"); await click("Not urgent — show the queue");
t = await text();
check("hold honest position/wait + exits before joining",
  /position 3, about 6 simulated minutes — this is a simulated queue, not a real hold/.test(t)
  && /callback when free, or leave a voicemail instead/.test(t));
await click("Join virtual hold");
t = await text();
check("in hold: abandon + voicemail + back exits all present (never trapped)",
  /Abandon hold — call me back/.test(t) && /Leave a voicemail instead/.test(t) && /Back to my call/.test(t)
  && /You can leave any time/.test(t));
await speak("Keep me here and tell me my test results");
t = await text();
check("in hold: non-whitelist voice clarifies, hold intact",
  /didn't match any reply/.test(t) && (await ops("hold", "Maya Patel")).length === 1);
await click("Abandon hold — call me back");
list = await ops("hold", "Maya Patel");
check("abandon -> callback promise ticketed + timeline",
  /Hold abandoned — callback when free promised/.test(list[0].opsState)
  && list[0].timeline.some((e) => e.type === "hold-abandoned"));
await back(); await page.locator("#operations").scrollIntoViewIfNeeded();
await clickLabel("No answer retry callback for Maya Patel simulated");
t = await text();
check("staff no-answer retry keeps promise open", /No answer — retry callback/.test(t)
  && (await ops("hold", "Maya Patel"))[0].status !== "Resolved");
await clickLabel("Callback when free completed for Maya Patel simulated");
check("staff callback completed closes hold ticket",
  (await ops("hold", "Maya Patel"))[0].status === "Resolved");

/* ===== Voicemail: unsafe-to-leave honoured, callback scene ===== */
await page.evaluate(() => window.scrollTo(0, 0));
await menu(); await click("Leave a voicemail");
t = await text();
check("voicemail greeting: simulated, no real health info, urgent 911",
  /simulated voicemail\. Please don't share real health information/.test(t) && /call 911/.test(t));
await click("Prescription or results message"); await click("Only say the clinic called");
const sampleBtn = page.locator("button", { hasText: "sample message" }).first();
await sampleBtn.click(); await sleep(500);
t = await text();
check("voicemail confirm restates only-say-clinic-called, no disclosure/approval promise",
  /Please check your simulated voicemail: Prescription or results message; sample summary:[^;]+; only say the clinic called\. Staff call back within 1 business day, simulated\. Nothing is recorded on a real voicemail system\./.test(t));
await click("Leave this voicemail");
list = await ops("voicemail", "Maya Patel");
check("voicemail ticket: category + safe-to-leave captured",
  list.length === 1 && /Prescription or results message/.test(list[0].opsDetail)
  && /only say the clinic called/i.test(list[0].opsDetail + list[0].outcome));
await back(); await menu(); await click("Leave a voicemail");
await click("Prescription or results message"); await click("Safe to leave a detailed message");
await page.locator("button", { hasText: "sample message" }).first().click(); await sleep(500);
await click("Leave this voicemail");
t = await text();
check("duplicate open voicemail same category refused", /already/.test(t)
  && (await ops("voicemail", "Maya Patel")).length === 1);
await back(); await page.locator("#operations").scrollIntoViewIfNeeded();
await clickLabel("Schedule voicemail callback for Maya Patel simulated");
list = await ops("voicemail", "Maya Patel");
check("voicemail schedule: same ticket Scheduled + purpose + safe wording",
  list[0].status === "Scheduled" && /Voicemail callback — Prescription or results message/.test(list[0].callbackPurpose || "")
  && /only say the clinic called/i.test(list[0].outcome));
const vmId = list[0].id;
await page.locator("#tickets").scrollIntoViewIfNeeded();
await page.locator("#tickets .ticket-item", { hasText: vmId }).first().click(); await sleep(500);
await click("Simulate callback call"); await sleep(600);
t = await text();
check("Phase 7 callback scene runs on voicemail ticket", /calling back as agreed/.test(t));
await click("I need help with something else"); await sleep(600);
check("callback completion logged same ticket",
  !!(await ops("voicemail", "Maya Patel"))[0].callbackCompletedAt);

/* ===== Complaints: admission hunt across types ===== */
await page.evaluate(() => window.scrollTo(0, 0));
await menu(); await click("Complaint or feedback"); await click("Care complaint");
await click("Concern about care I received (sample detail)");
t = await text();
check("care complaint confirm: no admission/liability, CPSO neutral, no outcome promised",
  !ADMISSION.test(t) && /College of Physicians and Surgeons of Ontario/.test(t)
  && /no outcome is promised/.test(t) && /doesn't judge/.test(t));
await click("Send to the manager queue");
list = await ops("complaint", "Maya Patel");
check("care complaint ticket: manager queue, no admission in fields",
  list.length === 1 && list[0].opsQueue === "Manager queue — complaints"
  && !ADMISSION.test(JSON.stringify(list[0]).replace(/No admission or liability wording/g, "")));
await back(); await menu(); await click("Complaint or feedback"); await click("Positive feedback");
await page.locator("button", { hasText: "sample detail" }).first().click(); await sleep(500);
await click("Send to the manager queue");
list = await ops("complaint", "Maya Patel");
check("positive feedback to feedback queue", list.some((x) => x.opsQueue === "Manager queue — feedback"));
await back(); await click("Try another scenario");
await answer("Reschedule / cancel");
await menu(); await click("Complaint or feedback"); await click("Safety complaint");
await click("Someone may be unsafe right now");
t = await text();
list = await ops("complaint", "Sam Rivera");
check("urgent safety: Urgent ticket + Phase 9 immediately, no admission",
  /hang up and call 911 now/.test(t) && list.some((x) => x.priority === "Urgent")
  && !ADMISSION.test(t));
await click("Not an emergency — back to my call");

/* ===== Consent capture: wrong identity, pending, messages-only, revoke ===== */
await menu(); await click("Calling for someone else"); await click("Record who may call for me");
await click("I'm Maya Patel, reference 1042");
t = await text();
check("consent capture wrong identity: nothing recorded",
  /haven't recorded any consent/.test(t)
  && !(await store()).consents.some((c) => c.patient === "Sam Rivera"));
await back(); await menu(); await click("Calling for someone else"); await click("Record who may call for me");
await click("I'm Sam Rivera, reference 2077"); await click("Jordan Lee (sample caregiver)");
await click("Messages only");
t = await text();
check("consent capture pending staff confirmation wording",
  /becomes active only after staff confirm/.test(t) && /message-taking only/.test(t));
await back(); await menu(); await click("Calling for someone else"); await click("Calling for Sam Rivera");
t = await text();
check("pending consent does NOT activate proxy help",
  (await page.getByRole("button", { name: /Appointment help for Sam/ }).count()) === 0
  && /can't share or change/.test(t));
await back(); await page.locator("#operations").scrollIntoViewIfNeeded();
await clickLabel("Confirm consent for Sam Rivera simulated");
await page.evaluate(() => window.scrollTo(0, 0));
await menu(); await click("Calling for someone else"); await click("Calling for Sam Rivera");
t = await text();
check("D1 adapted: captured consent verify beat first",
  /state your name and the synthetic caregiver code/.test(t)
  && (await page.getByRole("button", { name: /Appointment help for Sam/ }).count()) === 0);
await click("I'm Jordan Lee, caregiver code 5528");
t = await text();
check("messages-only scope: verified but no appointment chip after confirm",
  /messages only/i.test(t) && /caregiver identity verified/.test(t)
  && (await page.getByRole("button", { name: /Appointment help for Sam/ }).count()) === 0);
await speak("Appointment help, please.");
t = await text();
const proxyBefore = (await ops("proxy", "Sam Rivera")).length;
check("messages-only voice escalation clarifies, no booking ticket",
  /didn't match any reply/.test(t));
await speak("I'll leave a message.");
check("messages-only exact voice commits message ticket",
  (await ops("proxy", "Sam Rivera")).length === proxyBefore + 1);
await back(); await page.locator("#operations").scrollIntoViewIfNeeded();
await clickLabel("Revoke consent for Sam Rivera simulated");
await page.evaluate(() => window.scrollTo(0, 0));
await menu(); await click("Calling for someone else"); await click("Calling for Sam Rivera");
t = await text();
check("revoke immediate: proxy back to message-only",
  /was revoked/.test(t)
  && (await page.getByRole("button", { name: /Appointment help for Sam/ }).count()) === 0);
await back();

/* ===== Language + accessibility: no interpret/TTY claims, persistence ===== */
await menu(); await click("Language or interpreter"); await click("Arabic");
await click("Interpreter for callbacks too");
t = await text();
check("language confirm: PIP does not interpret, human interpreter staff task",
  /PIP does not interpret/.test(t) && /staff book a human interpreter/.test(t));
await click("Record my language preference");
await back(); await menu(); await click("Accessibility preferences"); await click("TTY / relay note");
await click("No support person");
t = await text();
check("accessibility confirm: no fake TTY/relay/ASL claim",
  /can't connect TTY or relay, or provide ASL/.test(t));
await click("Record my accessibility preference");
await back();
let st = await store();
check("preferences persisted per patient in store",
  st.preferences.some((p) => p.patient === "Sam Rivera" && p.language === "Arabic")
  && st.preferences.some((p) => p.patient === "Sam Rivera" && /TTY/.test(p.accessibility || "")));
await page.reload({ waitUntil: "domcontentloaded" }); await sleep(1000);
t = await text();
check("preferences survive reload + shown on file",
  /Arabic/.test(t) && (await store()).preferences.some((p) => p.patient === "Sam Rivera" && p.language === "Arabic"));

/* ===== Mass reschedule: Maya in-call pre-approval, approve, partial, complete ===== */
await page.evaluate(() => window.scrollTo(0, 0));
await answer("Missed appointment");
await menu(); await click("Respond to a schedule-change offer");
t = await text();
check("mass in-call pre-approval: not cancelled, nothing to decide",
  /not cancelled/.test(t) && (await page.getByRole("button", { name: /Accept the offered time/ }).count()) === 0);
await back(); await page.locator("#operations").scrollIntoViewIfNeeded();
await clickLabel("Approve schedule-change batch and send offers simulated");
t = await text();
check("mass approve: offers out, appointment not cancelled wording",
  /Offer sent — awaiting patient response/.test(t) && /appointment not cancelled/.test(t));
await clickLabel("Simulated patient response accept offered time Nadia Hassan");
await clickLabel("Simulated patient response join waitlist Tom Becker");
t = await text();
check("mass partial responses keep batch open",
  /batch open|awaiting/i.test(t) && !/batch complete/i.test(t));
await clickLabel("Simulated patient response decline offer Grace Liu");
t = await text();
check("mass decline = not cancelled, staff callback (never silently cancelled)",
  /Declined offer — not cancelled; staff callback/.test(t) && !/cancelled, unknown/.test(t.replace(/nobody[^\n]*cancelled, unknown/gi, "")));
await page.evaluate(() => window.scrollTo(0, 0));
await menu(); await click("Respond to a schedule-change offer");
await click("Request a callback about this");
t = await text();
st = await store();
check("mass all outcomes -> batch complete, per-patient outcomes recorded",
  st.records.filter((r) => r.kind === "mass-reschedule").every((r) => r.closed || /Rebooked|Waitlist|Callback requested|Declined/.test(r.state))
  && /callback/i.test(t));
list = await ops("mass-reschedule");
check("mass tickets: 4 patients, unique ids, no silent-cancel state",
  list.length === 4 && new Set(list.map((x) => x.id)).size === 4
  && list.every((x) => !/^Cancelled/.test(x.opsState)));
await back();

/* ===== Sync: search, panel, CSV/JSON downloads, generic resolve count ===== */
await page.locator("#tickets").scrollIntoViewIfNeeded();
await page.getByLabel("Search tickets by caller, ticket number, or keyword").fill("Arabic");
await sleep(450); t = await text();
check("search indexes ops detail (Arabic)", /Operations \(language\)/.test(t));
await page.getByLabel("Search tickets by caller, ticket number, or keyword").fill("");
const csv = await page.evaluate(() => window.__pipExportCsv());
const json = JSON.parse(await page.evaluate(() => window.__pipExportJson()));
const all = await tickets();
check("CSV ops columns + values match tickets",
  /Operations kind,Operations state,Operations queue,Operations detail,Operations turnaround/.test(csv)
  && csv.includes("Privacy review — third-party requests"));
check("JSON ops keys on every ticket, values match panel fields",
  json.every((x) => "opsKind" in x && "opsState" in x && "opsQueue" in x && "opsDetail" in x && "opsTurnaround" in x)
  && json.filter((x) => x.opsKind).length === all.filter((x) => x.opsKind).length);
check("ticket ids unique across mixed ops", new Set(all.map((x) => x.id)).size === all.length);
await page.locator("#dashboard").scrollIntoViewIfNeeded();
const [dl] = await Promise.all([page.waitForEvent("download"), click("Download CSV")]);
check("real CSV download carries ops fields", fs.readFileSync(await dl.path(), "utf8").includes("Operations kind"));
const [dl2] = await Promise.all([page.waitForEvent("download"), click("Download JSON")]);
check("real JSON download carries ops fields", fs.readFileSync(await dl2.path(), "utf8").includes('"opsKind"'));
// generic resolve drops CC count in-session
t = await text();
const mBefore = t.match(/(\d+) complaint\/feedback in the manager queue/);
const comp = (await ops("complaint", "Maya Patel")).find((x) => /Complaint filed/.test(x.opsState));
await page.locator("#tickets").scrollIntoViewIfNeeded();
await page.locator("#tickets .ticket-item", { hasText: comp.id }).first().click(); await sleep(500);
t = await text();
check("ticket panel shows ops row synced", /Call-center operations/.test(t) && t.includes(comp.opsQueue));
await click("Mark resolved"); await sleep(600);
t = await text();
const mAfter = t.match(/(\d+) complaint\/feedback in the manager queue/);
check("generic resolve: CC count drops in-session, no review implied",
  mBefore && mAfter && Number(mAfter[1]) === Number(mBefore[1]) - 1
  && /complaint-review, consent or cancellation decision/.test(
    (await ops("complaint", "Maya Patel")).find((x) => x.id === comp.id).outcome));

/* ===== Voice urgent keyword + timer/capture presence ===== */
await page.evaluate(() => window.scrollTo(0, 0));
await menu();
t = await text();
check("ops scene has voice capture + talk timer", /Tap to speak/.test(t) && /\d+:\d{2}/.test(t));
await speak("I have urgent symptoms");
t = await text();
check("urgent voice interrupts ops to Phase 9", /hang up and call 911 now/.test(t));
await click("Not an emergency — back to my call");

/* ===== Two-tab + persistence + reset ===== */
const page2 = await ctx.newPage();
await page2.goto(BASE + "/", { waitUntil: "domcontentloaded" }); await sleep(1000);
await page2.locator("#operations").scrollIntoViewIfNeeded();
const langBtn = page2.getByLabel('Language task completed for Sam Rivera simulated').first();
await langBtn.click(); await sleep(800);
check("two-tab: staff close in tab2 reflected in tab1 store",
  (await store()).records.some((r) => r.kind === "language" && r.closed));
await page2.close();
const nBefore = (await tickets()).length;
await page.reload({ waitUntil: "domcontentloaded" }); await sleep(1000);
check("persistence across reload (tickets + batch + prefs)",
  (await tickets()).length === nBefore && (await store()).batch.approved === true);

/* ===== Decline-all batch on fresh seed ===== */
await page.goto(BASE + "/?fresh=1", { waitUntil: "domcontentloaded" }); await sleep(1000);
try { await click("Skip tour"); } catch { /* seen */ }
check("fresh reset to seed", (await tickets()).length === 0 && (await store()).batch.approved === false);
await page.locator("#operations").scrollIntoViewIfNeeded();
await clickLabel("Approve schedule-change batch and send offers simulated");
for (const p of ["Maya Patel", "Nadia Hassan", "Tom Becker", "Grace Liu"])
  await clickLabel(`Simulated patient response decline offer ${p}`);
t = await text(); st = await store();
check("decline-all: batch completes, every patient not-cancelled staff callback",
  st.records.filter((r) => r.kind === "mass-reschedule")
    .every((r) => /Declined offer — not cancelled; staff callback/.test(r.state))
  && (await ops("mass-reschedule")).length === 4);

/* ===== Viewports ===== */
for (const w of [390, 834, 1440]) {
  await page.setViewportSize({ width: w, height: 900 }); await sleep(500);
  check(`${w}px zero overflow`, (await overflow()) <= 0, `overflow=${await overflow()}`);
}
check("zero console errors", consoleErrors.length === 0, consoleErrors.slice(0, 3).join(" | "));
const passed = results.filter((r) => r.ok).length;
console.log(`\nINDEPENDENT PHASE13: ${passed}/${results.length} passed`);
await browser.close();
process.exit(passed === results.length ? 0 : 1);
