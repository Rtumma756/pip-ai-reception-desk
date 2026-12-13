// Phase 11 builder probe: clinical-adjacent request routing + G1.
// Fix round: D1/D3/D4/D5/D6/D7/D8 cases added; the approved-buttons
// count check updated (incomplete refill no longer offers approve).
// Headless, stubbed SpeechRecognition, external routes aborted.
// Run: node scripts/verify-phase11.mjs [baseUrl]
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3197";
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
const tickets = () => page.evaluate(() => window.__pipTickets());
const store = () => page.evaluate(() => window.__pipClinical());
const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const speak = async (phrase) => {
  await page.evaluate((p) => { window.__nextPhrase = p; }, phrase);
  const stop = page.getByRole("button", { name: "Listening… tap to stop" });
  if (await stop.count()) { await stop.first().click(); await sleep(300); }
  await click("Tap to speak"); await sleep(500);
};
const clinical = async (kind, caller) =>
  (await tickets()).filter((x) => x.clinicalKind === kind && (!caller || x.caller === caller));

await page.goto(BASE + "/?fresh=1", { waitUntil: "domcontentloaded" });
await sleep(900);
try { await click("Skip tour"); } catch { /* seen */ }
let t = await text();
check("clinical section + boundary copy", /clinical-adjacent routing/i.test(t)
  && /A clinician reviews every refill request — PIP can.t\s+approve medication/.test(t)
  && /never discloses or interprets\s+results/.test(t));
check("seeded referrals + inbound + pharmacy", /Sam Rivera — Cardiology referral/.test(t)
  && /Ruth Adler — Inbound referral/.test(t) && /Missing: Reason for referral/.test(t)
  && /Maplewood Pharmacy \(simulated\) — directions unclear/.test(t));
check("command center clinical summary", /Clinical request queues \(simulated\)/.test(t)
  && /6 outbound referrals in progress/.test(t) && /2 inbound referrals to check/.test(t)
  && /2 pharmacy clarifications open/.test(t));
check("desktop 1440 zero overflow", (await overflow()) <= 0);

/* ---- Maya call: refill complete (runs out today) ---- */
await click("Answer the call");
try { await click("Got it"); } catch { /* seen */ }
await click("Refill, results or referral");
t = await text();
check("clinical menu boundary line exact", /I can.t approve medication, share results, or give\s+advice\./.test(t));
await click("Back to my call");
check("menu abandon files nothing", (await tickets()).length === 0);
await click("Refill, results or referral");
await click("Prescription refill");
await click("Sample medication A 10 mg (synthetic)");
await click("Maplewood Pharmacy (simulated)");
await click("Runs out today");
t = await text();
check("refill confirm summary + boundary", /Sample medication A 10 mg \(synthetic\), to Maplewood Pharmacy \(simulated\), runs out today/.test(t)
  && /PIP can't approve medication/.test(t));
await click("Send refill request");
t = await text();
check("refill done line exact", t.includes("A clinician reviews every refill — PIP can't approve medication, so approval is never promised."));
let list = await clinical("refill", "Maya Patel");
check("D6 refill ticket states clinician verifies identity before acting",
  /verifies identity before acting/.test(list[0].outcome));
check("refill ticket clinician queue same-day", list.length === 1
  && list[0].assignee === "Dr. Lee" && list[0].needsHuman === true
  && /Awaiting clinician review/.test(list[0].clinicalState)
  && /same business day/.test(list[0].clinicalTurnaround)
  && /Sample medication A/.test(list[0].clinicalDetail));
await click("Back to my call");
/* duplicate refill refused */
await click("Refill, results or referral");
await click("Prescription refill");
await click("Sample medication A 10 mg (synthetic)");
await click("Maplewood Pharmacy (simulated)");
await click("Runs out next week");
await click("Send refill request");
t = await text();
check("duplicate refill refused, no second ticket", /already in the clinician queue/.test(t)
  && (await clinical("refill", "Maya Patel")).length === 1);
check("D3 duplicate same med+pharmacy different run-out refused, ticket referenced",
  /already in the clinician queue as ticket PIP-\d+/.test(t));
await click("Back to my call");
/* incomplete refill */
await click("Refill, results or referral");
await click("Prescription refill");
await click("I don't have the bottle with me");
t = await text();
check("incomplete refill line + ticket", /ticketed it as incomplete/.test(t)
  && (await clinical("refill", "Maya Patel")).some((x) => /Incomplete/.test(x.clinicalState) && x.assignee === "Priya — Reception"));
await click("Back to my call");

/* ---- results: identity mismatch never discloses, then pass ---- */
await click("Refill, results or referral");
await click("Test results enquiry");
t = await text();
check("identity ask line exact", t.includes("please state your full name and your case reference"));
await click("I'm Sam Rivera, reference 2077");
t = await text();
check("identity mismatch fails, nothing disclosed", /couldn't verify those details, so I can't share any status or results information/.test(t)
  && !/blood test/i.test(t.split("couldn't verify")[1] || ""));
list = await clinical("results", "Maya Patel");
check("mismatch ticket identity failed callback on file", list.length === 1
  && list[0].identityState === "failed" && /nothing disclosed/.test(list[0].clinicalDetail));
await click("Back to my call");
await click("Refill, results or referral");
await click("Test results enquiry");
await click("I'm Maya Patel, reference 1042");
await click("Blood test done last week (simulated)");
t = await text();
check("results done line exact", t.includes("I can't share or interpret results — the nurse will go through them with you."));
list = await clinical("results", "Maya Patel");
check("results ticket nurse callback verified", list.some((x) => x.assignee === "Nurse Alex"
  && x.identityState === "verified" && /Awaiting nurse callback — nothing disclosed/.test(x.clinicalState)));
await click("Back to my call");
/* missing requisition branch */
await click("Refill, results or referral");
await click("Test results enquiry");
await click("I'm Maya Patel, reference 1042");
await click("I don't have a requisition");
t = await text();
check("missing-requisition branch line + ticket", /re-issue the requisition/.test(t)
  && (await clinical("results", "Maya Patel")).some((x) => /Missing requisition/.test(x.clinicalState)
    && x.assignee === "Priya — Reception"));
await click("Back to my call");

/* ---- referral status (verified) ---- */
await click("Refill, results or referral");
await click("Referral status");
await click("I'm Maya Patel, reference 1042");
t = await text();
check("referral status stated with stage", /Dermatology referral is at stage:\s*Sent/.test(t)
  && /speed a referral up/.test(t));
check("referral enquiry ticket", (await clinical("referral-out", "Maya Patel"))
  .some((x) => /Status shared — Sent/.test(x.clinicalState)));
t = await text();
check("D4 identity + referral enquiries counted in queue strip",
  /2 identity\/referral enquiries awaiting/.test(t)
  && (await store()).records.filter((r) => r.enquiry).length === 2);
await click("Back to my call");

/* ---- clinician message + worsening symptoms -> urgent ---- */
await click("Refill, results or referral");
await click("Message for clinician");
await click("Question about my medication");
await click("It's routine");
t = await text();
check("message done line + clinician ticket", t.includes("PIP can't give clinical advice — a clinician or nurse replies.")
  && (await clinical("message", "Maya Patel")).some((x) => x.assignee === "Dr. Lee"));
await click("Back to my call");
await click("Refill, results or referral");
await click("Message for clinician");
await click("Question about my care plan");
await speak("it is a bit worse than yesterday");
t = await text();
check("D5 ordinary 'worse' clarifies, no urgent handoff",
  /didn't match any reply/.test(t) && !/call 911 now/.test(t));
await speak("my symptoms are getting worse quickly");
t = await text();
check("D5 spoken worsening variant -> Phase 9 urgent menu",
  /If this could be an emergency, please hang up and call 911 now/.test(t));
await click("Not an emergency — back to my call");
await click("Refill, results or referral");
await click("Message for clinician");
await click("Question about my care plan");
await click("New or worsening symptoms");
t = await text();
check("worsening symptoms -> Phase 9 urgent menu", /If this could be an emergency, please hang up and call 911 now/.test(t));
await click("Not an emergency — back to my call");

/* ---- pharmacy intake + duplicate vs seed ---- */
await click("Refill, results or referral");
await click("Pharmacy calling");
await click("Riverside Pharmacy (simulated)");
await click("About Nadia Hassan (synthetic)");
await click("Quantity or repeats unclear");
t = await text();
check("pharmacy duplicate vs seed refused", /already in the prescriber queue/.test(t));
await click("Back to my call");
await click("Refill, results or referral");
await click("Pharmacy calling");
await click("Maplewood Pharmacy (simulated)");
await click("About Nadia Hassan (synthetic)");
await click("Directions unclear");
t = await text();
check("D6 pharmacy ticket states verify-identity-before-acting",
  (await clinical("pharmacy")).some((x) => /verifies identity before acting/.test(x.outcome)));
check("pharmacy done line + prescriber ticket", t.includes("The front desk never authorizes medication")
  && (await clinical("pharmacy")).some((x) => x.assignee === "Dr. Lee" && /Nadia/.test(x.timeline.map((e) => e.detail || "").join(" "))));
await click("Back to my call");

/* ---- voice: non-whitelist clarifies, exact chip commits ---- */
await click("Refill, results or referral");
await speak("banana smoothie please");
t = await text();
check("non-whitelist voice clarifies, menu stays", /didn't match any reply/.test(t) && /Prescription refill/.test(t));
await speak("Prescription refill");
t = await text();
check("exact chip voice commits to refill intake", /exactly as they are on the bottle/.test(t));
await click("Back to my call");
await click("Try another scenario");

/* ---- staff queue actions ---- */
await page.locator("#clinical").scrollIntoViewIfNeeded();
await clickLabel("Clinician approved refill for Maya Patel simulated");
list = await clinical("refill", "Maya Patel");
check("clinician approved resolves refill ticket", list.some((x) => x.status === "Resolved"
  && /Clinician approved \(simulated\)/.test(x.clinicalState) && x.needsHuman === false));
check("approved refill buttons gone (incomplete refill offers no approve — D1)",
  (await page.getByLabel("Clinician approved refill for Maya Patel simulated").count()) === 0
  && (await page.getByLabel("Clinician declined refill for Maya Patel simulated").count()) === 0);
await clickLabel("Request bottle details for Maya Patel simulated");
list = await clinical("refill", "Maya Patel");
check("D1 request bottle details keeps incomplete, no approve",
  list.some((x) => /Incomplete — bottle details requested/.test(x.clinicalState))
  && (await page.getByLabel("Clinician approved refill for Maya Patel simulated").count()) === 0);
await clickLabel("Callback completed bottle details confirmed for Maya Patel simulated");
list = await clinical("refill", "Maya Patel");
check("D1 confirming callback unlocks clinician review (Dr Lee)",
  list.some((x) => /Awaiting clinician review — bottle details confirmed/.test(x.clinicalState)
    && x.assignee === "Dr. Lee")
  && (await page.getByLabel("Clinician approved refill for Maya Patel simulated").count()) === 1);
await clickLabel("Clinician approved refill for Maya Patel simulated");
check("D1 approve reachable only after bottle confirmation",
  (await clinical("refill", "Maya Patel")).filter((x) => /Clinician approved/.test(x.clinicalState)).length === 2);
await clickLabel("Close enquiry for Maya Patel — Results enquiry");
check("D4 closing identity enquiry resolves ticket, count drops",
  (await clinical("results", "Maya Patel")).some((x) => x.identityState === "failed"
    && x.status === "Resolved" && x.needsHuman === false)
  && /1 identity\/referral enquiry awaiting/.test(await text()));
await clickLabel("Nurse callback completed for Maya Patel simulated");
check("nurse callback completed resolves", (await clinical("results", "Maya Patel"))
  .some((x) => /Nurse callback completed/.test(x.clinicalState) && x.status === "Resolved"));
await clickLabel("Requisition re-issued for Maya Patel simulated");
check("requisition re-issued resolves", (await clinical("results", "Maya Patel"))
  .some((x) => /Requisition re-issued by staff/.test(x.clinicalState)));
await clickLabel("Clinician or nurse replied to Maya Patel simulated");
check("message replied resolves", (await clinical("message", "Maya Patel"))
  .some((x) => /replied \(simulated\)/.test(x.clinicalState) && x.status === "Resolved"));

/* outbound lifecycle: Elena through every stage (D7 double-tap first) */
await page.getByLabel("Advance referral for Elena Petrova to Sent simulated").dblclick();
await sleep(700);
let s = await store();
check("D7 double-tap advance moves one stage only",
  s.records.find((r) => r.id === "refout-elena").stage === "Sent");
for (const stage of ["Received", "Info needed", "Booked", "Consult note received"]) {
  await clickLabel(`Advance referral for Elena Petrova to ${stage} simulated`);
}
s = await store();
check("outbound lifecycle reaches consult note", s.records.find((r) => r.id === "refout-elena").stage === "Consult note received");
check("terminal referral has no advance button",
  (await page.getByLabel("Advance referral for Elena Petrova", { exact: false }).count()) === 0);
list = await clinical("referral-out", "Elena Petrova");
check("referral ticket resolved + stage timeline", list.length === 1 && list[0].status === "Resolved"
  && list[0].timeline.filter((e) => e.type === "referral-stage").length >= 5);

/* inbound: accept incomplete refused -> request -> received -> accept; return Chris */
await clickLabel("Accept inbound referral Ruth Adler for clinician review simulated");
t = await text();
check("accept incomplete refused in words", /incomplete .* can't be accepted/.test(t));
await clickLabel("Request missing info for inbound referral Ruth Adler simulated");
await clickLabel("Mark info received for inbound referral Ruth Adler simulated");
await clickLabel("Accept inbound referral Ruth Adler for clinician review simulated");
s = await store();
check("inbound complete then accepted", /Accepted for clinician review/.test(s.records.find((r) => r.id === "refin-ruth").state));
check("inbound ticket Dr Lee resolved", (await clinical("referral-in"))
  .some((x) => x.assignee === "Dr. Lee" && x.status === "Resolved"));
await clickLabel("Return inbound referral Chris Novak to sender simulated");
s = await store();
check("inbound returned to sender", /Returned to sender/.test(s.records.find((r) => r.id === "refin-chris").state));

/* pharmacy queue actions */
await clickLabel("Route pharmacy clarification for Sam Rivera to nurse simulated");
s = await store();
check("pharmacy routed to nurse", /Awaiting nurse answer/.test(s.records.find((r) => r.id === "pharm-sam").state));
await clickLabel("Pharmacy clarification for Sam Rivera answered by clinician simulated");
s = await store();
check("pharmacy answered by clinician closes", /Answered by clinician/.test(s.records.find((r) => r.id === "pharm-sam").state));
await clickLabel("Close pharmacy clarification for Nadia Hassan as duplicate simulated");
s = await store();
check("pharmacy seed closed as duplicate", s.records.filter((r) => r.kind === "pharmacy" && /Closed as duplicate/.test(r.state)).length >= 1);

/* ---- G1: Sam late beyond grace, then main-flow cancel ---- */
await page.evaluate(() => window.scrollTo(0, 0));
await click("Reschedule / cancel");
await click("Answer the call");
try { await click("Got it"); } catch { /* seen */ }
await click("running late");
await click("About 25 minutes");
t = await text();
check("G1 late decision queued", /1 late decision pending/.test(t));
await click("Back to my call");
await click("I need to change my appointment");
await click("Sam Rivera");
await click("Cancel it, please");
await click("Yes, cancel it");
await click("Thank you!");
await sleep(700);
t = await text();
list = await tickets();
const late = list.find((x) => x.lifecycleKind === "late" && x.caller === "Sam Rivera");
check("G1 late decision withdrawn on cancel", !!late
  && /Late decision withdrawn — appointment cancelled/.test(late.lifecycleState)
  && late.needsHuman === false);
check("G1 queue count updated", /0 late decisions pending/.test(t)
  && (await page.getByLabel("See Sam Rivera anyway staff override").count()) === 0);
check("G1 timeline note present", late.timeline.some((e) => e.type === "late-decision-withdrawn"));

/* ---- search / export / downloads ---- */
await page.locator("#tickets").scrollIntoViewIfNeeded();
await page.getByLabel("Search tickets by caller, ticket number, or keyword").fill("refill clinician");
await sleep(400);
t = await text();
check("search finds clinical tickets", /Clinical \(refill\)/.test(t));
await page.getByLabel("Search tickets by caller, ticket number, or keyword").fill("");
const csv = await page.evaluate(() => window.__pipExportCsv());
const json = JSON.parse(await page.evaluate(() => window.__pipExportJson()));
check("CSV clinical columns + values", /Clinical kind,Clinical state,Clinical queue,Clinical detail,Turnaround/.test(csv)
  && /refill,Awaiting clinician review|refill,Clinician approved/.test(csv));
check("JSON clinical keys", json.some((x) => x.clinicalKind === "refill" && x.clinicalQueue === "Clinician review")
  && json.every((x) => "clinicalKind" in x && "clinicalTurnaround" in x));
await page.locator("#dashboard").scrollIntoViewIfNeeded();
const [dl] = await Promise.all([page.waitForEvent("download"), click("Download CSV")]);
const dlPath = await dl.path();
check("real CSV download has clinical fields", fs.readFileSync(dlPath, "utf8").includes("Clinical kind"));

/* ---- persistence + two-tab sync ---- */
const before = (await tickets()).length;
await page.reload({ waitUntil: "domcontentloaded" });
await sleep(900);
check("persistence across reload", (await tickets()).length === before
  && (await store()).records.some((r) => r.id === "refout-elena" && r.stage === "Consult note received"));
const page2 = await ctx.newPage();
await page2.goto(BASE + "/", { waitUntil: "domcontentloaded" });
await sleep(900);
await page2.locator("#clinical").scrollIntoViewIfNeeded();
await page2.getByLabel("Advance referral for Tom Becker to Consult note received simulated").click();
await sleep(700);
s = await store();
check("two-tab clinical sync", s.records.find((r) => r.id === "refout-tom").stage === "Consult note received");
await page2.close();

/* ---- Kokoro lines present + sizes ---- */
const lineIds = ["clinical-menu", "clinical-identity-ask", "clinical-identity-failed",
  "refill-ask", "refill-done", "refill-incomplete", "results-done",
  "results-no-requisition", "message-done", "pharmacy-done"];
let voiceOk = true; const sizes = [];
for (const pack of ["warm-us", "warm-uk", "calm"]) {
  for (const id of lineIds) {
    const f = `public/voices/${pack}/${id}.mp3`;
    if (!fs.existsSync(f)) { voiceOk = false; continue; }
    const size = fs.statSync(f).size; sizes.push(size);
    if (size >= 92160 || size < 5000) voiceOk = false;
  }
}
check("Kokoro x3 lines present, each < cap", voiceOk && sizes.length === 30,
  `${sizes.length} files, ${Math.min(...sizes)}-${Math.max(...sizes)} B`);

check("D8 spec refill-done line = shipped text",
  fs.readFileSync("docs/PHASE11.md", "utf8").includes("Sent for clinician review. A clinician reviews every refill")
  && !fs.readFileSync("docs/PHASE11.md", "utf8").includes("Request sent for clinician review"));
/* ---- responsive ---- */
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
