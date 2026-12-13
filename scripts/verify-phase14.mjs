// Phase 14 builder probe: recalls, check-in/out + D1 caregiver identity.
// Headless, stubbed SpeechRecognition, external routes aborted.
// Run: node scripts/verify-phase14.mjs [baseUrl]
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3194";
const results = []; const consoleErrors = [];
const check = (n, ok, d = "") => { results.push({ n, ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? " — " + d : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch();
const ctx = await browser.newContext({ timezoneId: "America/Toronto", viewport: { width: 1440, height: 950 }, acceptDownloads: true });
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
const btn = (name) => page.getByRole("button", { name, exact: false }).first();
const click = async (name) => { await btn(name).click(); await sleep(450); };
const clickLabel = async (label) => { await page.getByLabel(label, { exact: false }).first().click(); await sleep(450); };
const text = () => page.evaluate(() => document.body.innerText);
const callText = () => page.evaluate(() => document.querySelector(".demo-frame")?.innerText ?? "");
const tickets = () => page.evaluate(() => window.__pipTickets());
const store = () => page.evaluate(() => window.__pipFront());
const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const speak = async (phrase) => {
  await page.evaluate((p) => { window.__nextPhrase = p; }, phrase);
  const stop = page.getByRole("button", { name: "Listening… tap to stop" });
  if (await stop.count()) { await stop.first().click(); await sleep(300); }
  await click("Tap to speak"); await sleep(500);
};
const front = async (kind, caller) =>
  (await tickets()).filter((x) => x.opsKind === kind && (!caller || x.caller === caller));
const openTicket = async (id) => {
  await page.locator("#tickets").scrollIntoViewIfNeeded();
  await page.locator("#tickets .ticket-item", { hasText: id }).first().click();
  await sleep(450);
};
const frontMenu = async () => { await click("Recalls, check-in & check-out"); };
const opsMenu = async () => { await click("Queue, messages & preferences"); };
const pickScenario = async (name) => {
  await page.locator(".scenario-picker button", { hasText: name }).first().click();
  await sleep(450);
};
const back = async () => { await click("Back to my call"); };
const answer = async () => {
  await page.evaluate(() => window.scrollTo(0, 0));
  await click("Answer the call");
  try { await click("Got it"); } catch { /* seen */ }
};

await page.goto(BASE + "/?fresh=1", { waitUntil: "domcontentloaded" });
await sleep(900);
await click("Next"); await click("Next");
let t = await text();
check("tour updated to complete flow set",
  // D-W5: step 3 now also enumerates clinical/admin/operations queues.
  /Tickets, callbacks, clinical, admin and operations queues, recalls and check-in\/out/.test(t));
try { await click("Skip tour"); } catch { /* seen */ }
t = await text();
check("front-desk section + boundary copy", /recalls & check-in\/out/i.test(t)
  && /opt-outs honoured, nobody contacted twice/.test(t)
  && /no real SMS, email or\s+call is sent/.test(t)
  && /clinician determines what/.test(t)
  && /PIP never takes payment and asks for\s+no card details/.test(t));
check("seeded recall/check-in/check-out queues",
  /Maya Patel — Annual preventive check-up · Due this month/.test(t)
  && /Sam Rivera — Annual preventive check-up · Overdue by a simulated 2 months/.test(t)
  && /Tom Becker — opted out of recall contact/.test(t)
  && /Elena Petrova — Annual preventive check-up · Completed elsewhere/.test(t)
  && /Chris Novak — Checked in/.test(t)
  && /Nadia Hassan — Ready for check-out/.test(t));
check("command center front-desk summary",
  /Recalls & check-in\/out \(simulated\)/.test(t)
  && /4 recalls due \/ awaiting\s+simulated outreach/.test(t)
  && /1 opted out of\s+recall contact/.test(t)
  && /4 check-ins expected\/open\s+\(2 in the waiting room\)/.test(t)
  && /3 check-outs ready\/open/.test(t));
check("desktop 1440 zero overflow", (await overflow()) <= 0);

/* ---- Maya call: menu, abandon, identity fail ---- */
await answer();
await frontMenu();
t = await callText();
check("front menu boundary line exact",
  t.includes("I can help with recall visits, checking in, and checking out. Nothing here sends a real message or takes payment. This is simulated."));
check("voice capture + talk timer in front-desk scene",
  (await btn("Tap to speak").count()) >= 1 && /0:\d\d/.test(t));
await speak("book me something nice please");
t = await callText();
check("non-whitelist voice clarifies, chips stay", /didn't match any reply/.test(t));
await back();
check("menu abandon files nothing", (await tickets()).length === 0);
await frontMenu();
await click("Respond to a recall");
await click("I don't know my reference");
t = await callText();
check("recall identity fail confirms nothing, no category disclosed in call",
  /can't confirm anything patient-specific/.test(t)
  && !/annual preventive check-up/i.test(t.split("I couldn't verify").pop() ?? ""));
let list = await front("recall", "Maya Patel");
check("identity-fail ticket filed, nothing disclosed",
  list.length === 1 && /Identity not verified/.test(list[0].opsState)
  && list[0].identityState === "failed");
await back();

/* ---- Maya recall: book, duplicate, opt-out after booking ---- */
await frontMenu();
await click("Respond to a recall");
await click("I'm Maya Patel, reference 1042");
t = await callText();
check("recall due generic wording, clinician determines, no outreach yet",
  /due for a routine preventive visit/.test(t)
  && /clinician determines what's needed/.test(t)
  && /no diagnosis or results/.test(t)
  && /No outreach has been sent yet/.test(t));
await click("Book the recall visit");
await click("Thursday at 10:00 a.m.");
t = await callText();
check("recall booked + done line", /Recall visit booked — Thursday at 10:00 a\.m\./.test(t)
  && t.includes("No real message was sent, and your clinician decides what care is needed."));
list = (await front("recall", "Maya Patel")).filter((x) => /booked/.test(x.opsState));
check("recall booked ticket fields + slot + timeline", list.length === 1
  && list[0].slot === "Thursday at 10:00 a.m."
  && list[0].opsQueue === "Recall campaign — preventive care"
  && list[0].timeline.some((e) => e.type === "recall-response"));
await back();
await frontMenu();
await click("Respond to a recall");
await click("I'm Maya Patel, reference 1042");
t = await callText();
check("second recall response refused, opt-out still offered",
  /already recorded/.test(t) && /No second response/.test(t)
  && (await btn("Book the recall visit").count()) === 0
  && (await btn("Opt out of recall contact").count()) >= 1);
await click("Opt out of recall contact");
t = await callText();
check("opt-out confirm states permanence + no care effect",
  /permanently — no repeat contact/.test(t) && /doesn't cancel any appointment/.test(t));
await click("Yes — opt me out permanently");
t = await callText();
check("opt-out done line exact", t.includes("You're opted out of recall contact in this demo, permanently."));
check("opt-out permanent in store, booking unchanged",
  (await store()).optOuts.includes("Maya Patel")
  && (await store()).records.find((r) => r.id === "front-recall-maya").state.startsWith("Recall visit booked"));
await back();

/* ---- Maya check-in: forms + fee flag, duplicate ---- */
await frontMenu();
await click("Check in for my visit");
await click("I'm Maya Patel, reference 1042");
t = await callText();
check("check-in arrival shows forms + settings fee flag after identity",
  /Forms are outstanding/.test(t) && /\$25/.test(t)
  && /payment is handled by staff at the desk/i.test(t));
await click("I've arrived — check me in");
await click("Complete the sample form now");
t = await callText();
check("check-in fee beat: staff payment, no card details",
  /PIP never takes payment and never asks for card details/.test(t));
await click("Pay staff at the desk");
t = await callText();
check("check-in confirm summary + waiting status",
  /sample form completed now/.test(t) && /waiting room/.test(t)
  && /not a guarantee/.test(t));
await click("Confirm my check-in");
t = await callText();
check("check-in done line exact", t.includes("You're checked in, simulated. Please take a seat"));
list = await front("check-in", "Maya Patel");
check("check-in ticket state/detail/timeline", list.length === 1
  && /Checked in — in the waiting room/.test(list[0].opsState)
  && /Sample form completed now/.test(list[0].opsDetail)
  && /Sample form-completion fee: \$25/.test(list[0].opsDetail)
  && list[0].timeline.some((e) => e.type === "checkin-arrival")
  && list[0].timeline.some((e) => e.type === "checkin-waiting"));
await back();
await frontMenu();
await click("Check in for my visit");
await click("I'm Maya Patel, reference 1042");
t = await callText();
check("duplicate check-in restated, no duplicate recorded",
  /already checked in/.test(t) && /No duplicate check-in/.test(t)
  && (await front("check-in", "Maya Patel")).length === 1);
await back();

/* ---- Maya check-out: follow-up, instructions, receipt routing ---- */
await frontMenu();
await click("Check out after my visit");
await click("I'm Maya Patel, reference 1042");
t = await callText();
check("follow-up offer clinician-directed, PIP doesn't decide",
  /If your clinician asked you to return/.test(t)
  && /PIP doesn't decide whether you need one/.test(t));
await click("Book a follow-up visit");
await click("Friday at 2:30 p.m.");
t = await callText();
check("generic instructions, as-clinician-directed, no advice",
  /follow your clinician's instructions as directed/.test(t)
  && /PIP gives no clinical advice/.test(t)
  && !/take \d|mg\b|dosage|diagnos/i.test(t.split("generic summary").pop() ?? ""));
await click("I understand — continue");
t = await callText();
check("check-out confirm: fee/receipt routed to staff, no card",
  /follow-up booked — friday at 2:30 p\.m\./i.test(t)
  && /simulated receipt are handled by staff/.test(t)
  && /asks for no card details/.test(t));
await click("Confirm my check-out");
t = await callText();
check("check-out done line exact", t.includes("Check-out is ticketed for staff, simulated."));
list = await front("check-out", "Maya Patel");
check("check-out ticket awaiting staff receipt", list.length === 1
  && /simulated receipt to be issued by staff/.test(list[0].opsState)
  && list[0].timeline.some((e) => e.type === "checkout-followup"));
await back();
await frontMenu();
await click("Check out after my visit");
await click("I'm Maya Patel, reference 1042");
t = await callText();
check("duplicate check-out restated", /already recorded/.test(t)
  && /No duplicate check-out/.test(t));
await back();
await click("Try another scenario");

/* ---- board: outreach, batch opt-out skip, responses, staff ---- */
await page.locator("#frontdesk").scrollIntoViewIfNeeded();
await clickLabel("Send simulated recall outreach to Sam Rivera");
t = await text();
check("simulated outreach sent, no real message",
  /Sam Rivera: simulated outreach sent — awaiting response\. No real message was sent/.test(t)
  && /1 awaiting patient\s+response/.test(t));
await clickLabel("Send simulated recall outreach to Tom Becker");
t = await text();
check("outreach to opted-out refused in words",
  /Tom Becker has opted out of recall contact — no repeat contact\. Outreach refused/.test(t));
await clickLabel("Send simulated recall outreach to Maya Patel");
t = await text();
check("re-outreach after opt-out refused (booked patient)",
  /Maya Patel has opted out of recall contact — no repeat contact/.test(t));
await clickLabel("Send simulated recall outreach to all due patients");
t = await text();
check("batch outreach skips opted-out + contacted/responded",
  /Simulated outreach sent to 2 due patients/.test(t)
  && /Skipped 2 opted-out/.test(t)
  && /2 already contacted\/responded/.test(t));
await clickLabel("Send simulated recall outreach to all due patients");
t = await text();
check("batch duplicate outreach sends none",
  /Simulated outreach sent to 0 due patients/.test(t));
await clickLabel("Recall patient response book recall visit Grace Liu");
t = await text();
check("board simulated response book", /Grace Liu: Recall visit booked/.test(t));
await clickLabel("Recall patient response completed elsewhere Nadia Hassan");
t = await text();
check("board simulated response completed elsewhere",
  /Nadia Hassan: Recall completed elsewhere/.test(t));
await clickLabel("Forms received by staff for Ruth Adler simulated");
t = await text();
check("board forms received by staff", /Ruth Adler: forms received by staff/.test(t));
await clickLabel("Call patient in Chris Novak simulated");
t = await text();
check("board call patient in closes check-in",
  /Chris Novak: called in by staff — check-in complete/.test(t));
await clickLabel("Simulated receipt issued by staff for Maya Patel");
t = await text();
check("board staff receipt completes check-out, PIP took no payment",
  /Maya Patel: simulated receipt issued by staff; PIP took no payment/.test(t));
await clickLabel("Follow-up booked by staff for Nadia Hassan simulated");
await clickLabel("Simulated receipt issued by staff for Nadia Hassan");
await clickLabel("Check-out complete for Nadia Hassan simulated");
t = await text();
check("board check-out staff flow complete",
  /Nadia Hassan: check-out complete/.test(t)
  && (await store()).records.find((r) => r.id === "front-checkout-nadia").closed === true);

/* ---- Sam call: outreach response decline, check-in/out no fee ---- */
await page.evaluate(() => window.scrollTo(0, 0));
await pickScenario("Reschedule / cancel");
await answer();
await frontMenu();
await click("Respond to a recall");
await click("I'm Sam Rivera, reference 2077");
t = await callText();
check("Sam recall outreach-sent wording, overdue generic",
  /overdue by a simulated 2 months/.test(t)
  && /Simulated outreach was sent/.test(t)
  && /no real message was sent/.test(t));
await click("Decline this recall");
t = await callText();
check("recall decline is not opt-out", /Recall declined for this campaign/.test(t)
  && !(await store()).optOuts.includes("Sam Rivera"));
await back();
await frontMenu();
await click("Check in for my visit");
await click("I'm Sam Rivera, reference 2077");
t = await callText();
check("Sam check-in forms complete, no fee flag",
  /forms are complete/i.test(t) && /no fee flag/i.test(t));
await click("I've arrived — check me in");
await click("Confirm my check-in");
t = await callText();
check("Sam checked in", t.includes("You're checked in, simulated."));
await back();
await frontMenu();
await click("Check out after my visit");
await click("I'm Sam Rivera, reference 2077");
await click("No follow-up needed");
await click("I understand — continue");
t = await callText();
check("Sam check-out confirm no fee flag", /no fee flag — staff confirm/.test(t));
await click("Confirm my check-out");
list = await front("check-out", "Sam Rivera");
check("Sam check-out complete ticket", list.length === 1
  && /Check-out complete/.test(list[0].opsState));
await back();
await click("Try another scenario");

/* ---- Jordan: no identity, D1 caregiver mismatch/match ---- */
await pickScenario("New-patient booking");
await answer();
await frontMenu();
await click("Respond to a recall");
await click("I'm Maya Patel, reference 1042");
t = await callText();
check("Jordan stating Maya identity fails gate, nothing confirmed",
  /can't confirm anything patient-specific/.test(t));
await back();
await opsMenu();
await click("Calling for someone else");
await click("Calling for Maya Patel");
t = await callText();
check("D1 caregiver verification beat before appointment help",
  t.includes("Before I can help with someone else's appointments, please state your name and the synthetic caregiver code")
  && (await btn("Appointment help for Maya Patel").count()) === 0);
await click("I'm Jordan Lee, caregiver code 4417");
t = await callText();
check("D1 name mismatch: message-only, no appointment chip",
  /couldn't verify you as the named caregiver/.test(t)
  && (await btn("Appointment help for Maya Patel").count()) === 0);
await click("Leave a message for staff review");
list = (await tickets()).filter((x) => x.opsKind === "proxy"
  && /caregiver identity not verified/i.test(x.opsState || ""));
check("D1 mismatch ticketed message-only + staff review", list.length === 1
  && list[0].opsQueue === "Caregiver / proxy — staff review"
  && /nothing disclosed or changed/.test(list[0].opsDetail));
await back();
await opsMenu();
await click("Calling for someone else");
await click("Calling for Maya Patel");
await click("I'm Alex Patel, caregiver code 0000");
t = await callText();
check("D1 code mismatch: message-only, no appointment chip",
  /couldn't verify you as the named caregiver/.test(t)
  && (await btn("Appointment help for Maya Patel").count()) === 0);
await back();
await opsMenu();
await click("Calling for someone else");
await click("Calling for Maya Patel");
await click("I don't know the caregiver code");
t = await callText();
check("D1 unknown code: message-only, no appointment chip",
  /couldn't verify you as the named caregiver/.test(t)
  && (await btn("Appointment help for Maya Patel").count()) === 0);
await back();
await opsMenu();
await click("Calling for someone else");
await click("Calling for Maya Patel");
await speak("I'm Alex Patel, caregiver code 4417");
t = await callText();
check("D1 match by exact voice: verified + scope + appointment chip",
  /caregiver identity verified/.test(t)
  && /Recorded consent is on file for Alex Patel/.test(t)
  && (await btn("Appointment help for Maya Patel").count()) >= 1);
await click("Appointment help for Maya Patel");
list = (await tickets()).filter((x) => x.opsKind === "proxy"
  && /Caregiver identity verified/.test(x.opsDetail || ""));
check("D1 match ticketed under consent with verification recorded",
  list.length === 1 && list[0].opsQueue === "Caregiver / proxy — consent on file");
await back();

/* ---- urgent interrupt from front-desk scene ---- */
await frontMenu();
await click("I have urgent symptoms");
t = await callText();
check("urgent chip interrupts to Phase 9 guidance", /911/.test(t));
await click("Try another scenario");

/* ---- generic resolve sync + opt-out survives ---- */
list = await front("check-in", "Sam Rivera");
const genTicket = list[0];
t = await text();
const waitingBefore = (await store()).records
  .filter((r) => r.kind === "check-in" && r.state.startsWith("Checked in")).length;
await openTicket(genTicket.id);
await click("Mark resolved");
await sleep(600);
t = await text();
const genAfter = (await front("check-in", "Sam Rivera"))[0];
check("generic resolve closes front record, no decision implied, opt-out survives",
  genAfter.status === "Resolved" && /Closed by staff from inbox/.test(genAfter.opsState)
  && /no recall response\/opt-out, check-in, follow-up booking or payment decision/.test(genAfter.outcome)
  && (await store()).optOuts.includes("Maya Patel")
  && (await store()).records.filter((r) => r.kind === "check-in"
      && r.state.startsWith("Checked in")).length === waitingBefore - 1);

/* ---- search / export / downloads ---- */
await page.locator("#tickets").scrollIntoViewIfNeeded();
await page.getByLabel("Search tickets by caller, ticket number, or keyword").fill("opted out of recall");
await sleep(400);
t = await text();
check("search finds front-desk tickets", /Operations \(recall\)/.test(t));
await page.getByLabel("Search tickets by caller, ticket number, or keyword").fill("");
const csv = await page.evaluate(() => window.__pipExportCsv());
const json = JSON.parse(await page.evaluate(() => window.__pipExportJson()));
check("CSV front-desk kinds + values",
  /Operations kind,Operations state,Operations queue,Operations detail,Operations turnaround/.test(csv)
  && /recall,Recall visit booked/.test(csv)
  && /check-in,/.test(csv) && /check-out,/.test(csv));
check("JSON front-desk keys", json.some((x) => x.opsKind === "recall"
    && x.opsQueue === "Recall campaign — preventive care")
  && json.every((x) => "opsKind" in x && "opsTurnaround" in x));
await page.locator("#dashboard").scrollIntoViewIfNeeded();
const [dl] = await Promise.all([page.waitForEvent("download"), click("Download CSV")]);
check("real CSV download has front-desk fields",
  fs.readFileSync(await dl.path(), "utf8").includes("Recall campaign"));
const [dl2] = await Promise.all([page.waitForEvent("download"), click("Download JSON")]);
check("real JSON download has front-desk fields",
  fs.readFileSync(await dl2.path(), "utf8").includes('"opsKind": "check-in"'));

/* ---- persistence + two-tab sync ---- */
const before = (await tickets()).length;
await page.reload({ waitUntil: "domcontentloaded" });
await sleep(900);
check("persistence across reload (tickets, opt-outs, outcomes)",
  (await tickets()).length === before
  && (await store()).optOuts.includes("Maya Patel")
  && (await store()).records.find((r) => r.id === "front-recall-grace")
      .state.startsWith("Recall visit booked"));
const page2 = await ctx.newPage();
await page2.goto(BASE + "/", { waitUntil: "domcontentloaded" });
await sleep(900);
await page2.locator("#frontdesk").scrollIntoViewIfNeeded();
await page2.getByLabel("Recall patient response opt out of recall contact Grace Liu")
  .first().click();
await sleep(700);
check("two-tab front-desk sync (opt-out from tab 2)",
  (await store()).optOuts.includes("Grace Liu"));
await page2.close();

/* ---- fresh reset ---- */
await page.goto(BASE + "/?fresh=1", { waitUntil: "domcontentloaded" });
await sleep(900);
try { await click("Skip tour"); } catch { /* seen */ }
t = await text();
check("fresh link resets front-desk store to seed",
  (await tickets()).length === 0
  && /4 recalls due \/ awaiting\s+simulated outreach/.test(t)
  && (await store()).optOuts.length === 1);

/* ---- Kokoro lines present + sizes ---- */
const lineIds = ["front-menu", "recall-done", "recall-optout-done",
  "checkin-done", "checkout-done", "proxy-verify"];
let voiceOk = true; const sizes = [];
for (const pack of ["warm-us", "warm-uk", "calm"]) {
  for (const id of lineIds) {
    const f = `public/voices/${pack}/${id}.mp3`;
    if (!fs.existsSync(f)) { voiceOk = false; continue; }
    const size = fs.statSync(f).size; sizes.push(size);
    if (size >= 92160 || size < 5000) voiceOk = false;
  }
}
check("Kokoro x3 lines present, each < cap", voiceOk && sizes.length === 18,
  `${sizes.length} files, ${sizes.length ? Math.min(...sizes) : 0}-${sizes.length ? Math.max(...sizes) : 0} B`);
check("spec lines = shipped text (spot)",
  fs.readFileSync("app/recalls.tsx", "utf8").includes("Nothing here sends a real message or takes payment")
  && fs.readFileSync("app/operations.tsx", "utf8").includes("synthetic caregiver code on the consent record"));

for (const w of [834, 390]) {
  await page.setViewportSize({ width: w, height: 900 });
  await sleep(400);
  check(`${w}px zero overflow`, (await overflow()) <= 0);
}
check("zero console errors", consoleErrors.length === 0, consoleErrors.slice(0, 3).join(" | "));

const passed = results.filter((r) => r.ok).length;
console.log(`\n${passed}/${results.length} passed`);
for (const r of results.filter((x) => !x.ok)) console.log("FAILED:", r.n);
await browser.close();
process.exit(passed === results.length ? 0 : 1);
