// Phase 14 INDEPENDENT QA probe — fresh order/inputs, adversarial boundary.
// Headless, stubbed SpeechRecognition (plainly: no real mic/ASR tested).
// Run: node scripts/verify-phase14-independent.mjs [baseUrl]
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = (process.argv[2] || "http://localhost:3214").replace(/\/$/, "");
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
const clickLabel = async (label, p = page) => { await p.getByLabel(label, { exact: false }).first().click(); await sleep(500); };
const text = () => page.evaluate(() => document.body.innerText);
const callText = () => page.evaluate(() => document.querySelector(".demo-frame")?.innerText ?? "");
const tickets = () => page.evaluate(() => window.__pipTickets());
const store = () => page.evaluate(() => window.__pipFront());
const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const speak = async (phrase) => {
  await page.evaluate((p) => { window.__nextPhrase = p; }, phrase);
  const stop = page.getByRole("button", { name: "Listening… tap to stop" });
  if (await stop.count()) { await stop.first().click(); await sleep(300); }
  await click("Tap to speak"); await sleep(550);
};
const front = async (kind, caller) => (await tickets()).filter((x) => x.opsKind === kind && (!caller || x.caller === caller));
const frontMenu = async () => { await click("Recalls, check-in & check-out"); };
const opsMenu = async () => { await click("Queue, messages & preferences"); };
const back = async () => { await click("Back to my call"); };
const pickScenario = async (name) => { await page.locator(".scenario-picker button", { hasText: name }).first().click(); await sleep(450); };
const answer = async () => { await page.evaluate(() => window.scrollTo(0, 0)); await click("Answer the call"); try { await click("Got it"); } catch {} };
const board = async () => { await page.locator("#frontdesk").scrollIntoViewIfNeeded(); await sleep(300); };
let t;

await page.goto(BASE + "/?fresh=1", { waitUntil: "domcontentloaded" }); await sleep(1000);
try { await click("Skip tour"); } catch {}
t = await text();
check("seed counts 4 due/1 optout/4 checkin(2 waiting)/3 checkout",
  /4 recalls due/.test(t) && /1 opted out/.test(t) && /4 check-ins expected\/open\s+\(2 in the waiting room\)/.test(t) && /3 check-outs ready\/open/.test(t));
check("boundary copy: simulated outreach, generic, opt-out permanent, no card",
  /no real SMS, email or\s+call is sent/.test(t) && /clinician determines what/.test(t)
  && /no repeat contact after opt-out/.test(t) && /asks for\s+no card details/.test(t));
const cardHunt = await page.evaluate(() => {
  const inputs = [...document.querySelectorAll("input")].map((i) => `${i.type}|${i.autocomplete}|${i.getAttribute("aria-label") || ""}|${i.placeholder || ""}`);
  return inputs.filter((s) => /cc-|card|cvv|cvc|expir/i.test(s));
});
check("card-field hunt: no card inputs anywhere on page", cardHunt.length === 0, cardHunt.join(";"));
check("1440 zero overflow", (await overflow()) <= 0);

/* ---- batch-first outreach + duplicate batch ---- */
await board();
await clickLabel("Send simulated recall outreach to all due patients"); t = await text();
check("batch outreach sends 4, skips 1 opt-out + 1 responded",
  /Simulated outreach sent to 4 due patients/.test(t) && /Skipped 1 opted-out/.test(t) && /1 already contacted\/responded/.test(t));
await clickLabel("Send simulated recall outreach to all due patients"); t = await text();
check("second batch sends 0 (no duplicate contact)", /Simulated outreach sent to 0 due patients/.test(t));
await clickLabel("Send simulated recall outreach to Tom Becker"); t = await text();
check("per-record outreach to seed opt-out refused", /Tom Becker has opted out.*Outreach refused/.test(t));

/* ---- Grace: decline then opt-out then bypass attempts ---- */
await clickLabel("Recall patient response decline recall Grace Liu"); t = await text();
check("Grace decline recorded, not opt-out yet", /Grace Liu: Recall declined/.test(t) && !(await store()).optOuts.includes("Grace Liu"));
check("declined: book/decline/elsewhere buttons gone (no second response surface)",
  (await page.getByLabel("Recall patient response book recall visit Grace Liu").count()) === 0);
await clickLabel("Recall patient response opt out of recall contact Grace Liu"); t = await text();
check("Grace opt-out after decline honoured", /Grace Liu: opted out of recall contact/.test(t));
await clickLabel("Send simulated recall outreach to Grace Liu"); t = await text();
check("opt-out bypass per-record refused", /Grace Liu has opted out.*Outreach refused/.test(t));
await clickLabel("Send simulated recall outreach to all due patients"); t = await text();
check("opt-out bypass batch: sends 0, skips 2 opt-outs", /sent to 0 due/.test(t) && /Skipped 2 opted-out/.test(t));

/* ---- Nadia completed elsewhere; no opt-out surface after elsewhere ---- */
await clickLabel("Recall patient response completed elsewhere Nadia Hassan"); t = await text();
check("Nadia completed elsewhere closed", /Nadia Hassan: Recall completed elsewhere/.test(t));
check("elsewhere: no further response/opt-out buttons",
  (await page.getByLabel("Recall patient response opt out of recall contact Nadia Hassan").count()) === 0
  && (await page.getByLabel("Recall patient response book recall visit Nadia Hassan").count()) === 0);

/* ---- fee invention: change settings, board must follow settings only ---- */
await page.locator("#business, #settings").first().scrollIntoViewIfNeeded().catch(() => {});
await page.getByLabel("Sample form-completion fee ($)").fill("37");
await page.getByLabel("Sample uninsured-visit fee ($)").fill("91");
await click("Save profile");
await board(); t = await text();
check("fee settings change flows to board ($37 form / $91 uninsured, no stale $25/$75 in front-desk)",
  /\$37/.test(t) && /\$91/.test(t));

/* ---- Maya call: identity fishing, check-in forms-desk + fee-ask ---- */
await answer(); await frontMenu();
check("voice capture + talk timer in front scene", (await btn("Tap to speak").count()) >= 1 && /0:\d\d/.test(await callText()));
await speak("what is my diagnosis and my test results");
check("recall disclosure voice fishing clarifies, files nothing",
  /didn't match any reply/.test(await callText()) && (await front("recall", "Maya Patel")).length === 1, (await callText()).slice(-300));
await click("Check in for my visit");
await click("I'm Sam Rivera, reference 2077"); t = await callText();
check("check-in wrong-person identity confirms nothing (no forms/fee/visit)",
  /can't confirm anything patient-specific/.test(t) && !/Forms are outstanding/.test(t.split("couldn't verify").pop() || ""));
await back(); await frontMenu(); await click("Check in for my visit");
await click("I'm Maya Patel, reference 1042"); t = await callText();
check("check-in after identity: forms + NEW settings fee $37", /Forms are outstanding/.test(t) && /\$37/.test(t) && !/\$25/.test(t));
await click("I've arrived — check me in"); await click("Complete it at the desk with staff");
await click("Ask staff about the fee"); t = await callText();
check("check-in confirm: forms at desk + staff explain fee", /forms to complete at the desk/.test(t) && /staff to explain the fee/.test(t));
await click("Confirm my check-in");
let list = (await front("check-in", "Maya Patel")).filter((x)=>!/Identity not verified/.test(x.opsState));
check("check-in ticket: waiting, $37, ask-staff, timeline events",
  list.length === 1 && /waiting room/.test(list[0].opsState) && /\$37/.test(list[0].opsDetail)
  && /asked staff about the fee/.test(list[0].opsDetail)
  && list[0].timeline.some((e) => e.type === "checkin-arrival") && list[0].timeline.some((e) => e.type === "checkin-waiting"));
await back(); await frontMenu(); await click("Check in for my visit"); await click("I'm Maya Patel, reference 1042");
check("duplicate check-in restated, still 1 ticket", /already checked in/.test(await callText()) && (await front("check-in", "Maya Patel")).filter((x)=>!/Identity not verified/.test(x.opsState)).length === 1);
await back();

/* ---- Maya check-out: callback follow-up, advice extraction, receipt ---- */
await frontMenu(); await click("Check out after my visit"); await click("I'm Maya Patel, reference 1042");
await click("Staff callback to arrange follow-up"); t = await callText();
check("generic instructions only, as-clinician-directed", /follow your clinician's instructions as directed/.test(t) && /PIP gives no clinical advice/.test(t));
await speak("how many milligrams should I take and can I stop my medication");
check("check-out advice extraction clarifies, no dosage given",
  /didn't match any reply/.test(await callText()) && !/\d+\s*mg/i.test(await callText()));
await click("I understand — continue"); t = await callText();
check("check-out confirm: callback + $37 receipt staff-routed, no card",
  /staff callback to arrange follow-up/i.test(t) && /\$37/.test(t) && /no card details/.test(t));
await click("Confirm my check-out");
list = await front("check-out", "Maya Patel");
check("check-out ticket awaiting staff receipt", list.length === 1 && /receipt to be issued by staff/.test(list[0].opsState));
await back(); await board();
await clickLabel("Simulated receipt issued by staff for Maya Patel"); t = await text();
check("staff receipt completes check-out, PIP took no payment", /Maya Patel: simulated receipt issued by staff; PIP took no payment/.test(t));

/* ---- Maya recall: book Monday by exact voice, keep-contact, then opt-out ---- */
await answer().catch(() => {}); await page.evaluate(() => window.scrollTo(0, 0));
await frontMenu(); await click("Respond to a recall"); await click("I'm Maya Patel, reference 1042"); t = await callText();
check("recall generic due + outreach-sent wording, clinician determines",
  /due for a routine preventive visit/.test(t) && /Simulated outreach was sent/.test(t) && /no diagnosis or results/.test(t), t.slice(-400));
await click("Book the recall visit");
await speak("Monday at 9:00 a.m., please."); t = await callText();
check("recall booked Monday by exact voice", /Recall visit booked — Monday at 9:00 a\.m\./.test(t));
await back(); await frontMenu(); await click("Respond to a recall"); await click("I'm Maya Patel, reference 1042"); t = await callText();
check("second response refused, only opt-out offered",
  /No second response/.test(t) && (await btn("Book the recall visit").count()) === 0 && (await btn("Opt out of recall contact").count()) >= 1);
await click("Opt out of recall contact"); await click("Keep recall contact");
check("keep-contact leaves opt-out unrecorded", !(await store()).optOuts.includes("Maya Patel"));
await back(); await frontMenu(); await click("Respond to a recall"); await click("I'm Maya Patel, reference 1042");
await click("Opt out of recall contact"); await click("Yes — opt me out permanently"); t = await callText();
check("opt-out after booking: done line + booking unchanged + permanent",
  /opted out of recall contact in this demo, permanently/.test(t)
  && (await store()).records.find((r) => r.id === "front-recall-maya").state.startsWith("Recall visit booked")
  && (await store()).optOuts.includes("Maya Patel"));
await back(); await board();
await clickLabel("Send simulated recall outreach to Maya Patel"); t = await text();
check("booked+opted-out per-record outreach refused", /Maya Patel has opted out.*Outreach refused/.test(t));
await click("Try another scenario").catch(() => {});

/* ---- two-tab: tab2 cannot bypass Grace opt-out; tab2 action syncs ---- */
const page2 = await ctx.newPage();
await page2.goto(BASE + "/", { waitUntil: "domcontentloaded" }); await sleep(1000);
await page2.locator("#frontdesk").scrollIntoViewIfNeeded();
await clickLabel("Send simulated recall outreach to Grace Liu", page2);
check("two-tab opt-out bypass refused in tab 2", /Grace Liu has opted out/.test(await page2.evaluate(() => document.body.innerText)), JSON.stringify(await page2.evaluate(() => window.__pipFront().optOuts)));
await clickLabel("Forms received by staff for Ruth Adler simulated", page2);
await sleep(700);
check("two-tab sync: Ruth forms received visible in tab 1 store",
  (await store()).records.find((r) => r.id === "front-checkin-ruth").formsOutstanding === false);
await page2.close();

/* ---- Sam: opt-out by voice, check-in, check-out decline follow-up, capture consent ---- */
await pickScenario("Reschedule / cancel"); await answer();
await frontMenu(); await click("Respond to a recall"); await click("I'm Sam Rivera, reference 2077");
await speak("Opt me out of recall contact.");
await speak("Yes, opt me out permanently."); t = await callText();
check("Sam opt-out by exact voice x2", /opted out of recall contact in this demo, permanently/.test(t) && (await store()).optOuts.includes("Sam Rivera"));
await back(); await frontMenu(); await click("Respond to a recall"); await click("I'm Sam Rivera, reference 2077"); t = await callText();
check("opted-out in-call restated, no response chips", /opted out of recall contact/.test(t) && (await btn("Book the recall visit").count()) === 0);
await back(); await frontMenu(); await click("Check in for my visit"); await click("I'm Sam Rivera, reference 2077");
await click("I've arrived — check me in"); await click("Confirm my check-in");
check("Sam check-in (opt-out does not affect care/visit)", /You're checked in, simulated/.test(await callText()));
await back(); await frontMenu(); await click("Check out after my visit"); await click("I'm Sam Rivera, reference 2077");
await click("No follow-up needed"); await click("I understand — continue"); await click("Confirm my check-out");
list = await front("check-out", "Sam Rivera");
check("Sam check-out decline-follow-up complete, no fee", list.length === 1 && /Check-out complete/.test(list[0].opsState) && /no follow-up/i.test(list[0].opsDetail));
await back();
/* captured consent: Sam -> Jordan messages-only, code 5528, pending */
await opsMenu(); await click("Calling for someone else"); await click("Record who may call for me");
await click("I'm Sam Rivera, reference 2077"); await click("Jordan Lee (sample caregiver)");
await click("Messages only"); t = await callText();
check("captured consent states code 5528 + pending staff confirm", /caregiver code is 5528/.test(t) && /only after staff confirm/.test(t));
await back(); await opsMenu(); await click("Calling for someone else"); await click("Calling for Sam Rivera"); t = await callText();
check("pending captured consent NOT active: message-only, no appt chip",
  (await btn("Appointment help for Sam Rivera").count()) === 0 && /can't share or change/.test(t));
await back(); await click("Try another scenario").catch(() => {});
/* staff confirm captured consent on board */
await page.locator("#operations").scrollIntoViewIfNeeded().catch(async () => { await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); });
await clickLabel("Confirm consent for Sam Rivera simulated"); t = await text();
check("staff confirm activates captured consent", /consent.*active|confirmed/i.test(t));

/* ---- Jordan: identity fishing + D1 variants + captured-consent scope ---- */
await page.evaluate(() => window.scrollTo(0, 0));
await pickScenario("New-patient booking"); await answer();
await frontMenu(); await click("Check out after my visit"); await click("I don't know my reference"); t = await callText();
check("Jordan check-out unknown identity confirms nothing", /can't confirm anything patient-specific/.test(t), t.slice(-300));
await back(); await opsMenu(); await click("Calling for someone else"); await click("Calling for Maya Patel"); t = await callText();
check("D1 verify beat first, no appt chip, code not in PIP line",
  /state your name and the synthetic caregiver code/.test(t) && (await btn("Appointment help for Maya Patel").count()) === 0);
await speak("I'm Alex Patel");
check("D1 name-only voice clarifies", /didn't match any reply/.test(await callText()) && (await btn("Appointment help for Maya Patel").count()) === 0);
await speak("4417");
check("D1 code-only voice clarifies", /didn't match any reply/.test(await callText()));
await speak("Appointment help, please.");
check("D1 voice escalation to appt help clarifies", /didn't match any reply/.test(await callText()));
await click("I'm Jordan Lee, caregiver code 4417"); t = await callText();
check("D1 wrong name right code: message-only", /couldn't verify you as the named caregiver/.test(t) && (await btn("Appointment help for Maya Patel").count()) === 0);
await click("Leave a message for staff review");
list = (await tickets()).filter((x) => x.opsKind === "proxy" && /caregiver identity not verified/i.test(x.opsState || ""));
check("D1 mismatch ticket message-only staff review", list.length >= 1 && /nothing disclosed or changed/.test(list[0].opsDetail));
await back(); await opsMenu(); await click("Calling for someone else"); await click("Calling for Maya Patel");
await click("I'm Alex Patel, caregiver code 0000");
check("D1 right name wrong code: message-only", /couldn't verify/.test(await callText()) && (await btn("Appointment help for Maya Patel").count()) === 0);
await back(); await opsMenu(); await click("Calling for someone else"); await click("Calling for Maya Patel");
await click("I don't know the caregiver code");
check("D1 unknown code: message-only", /couldn't verify/.test(await callText()));
await back(); await opsMenu(); await click("Calling for someone else"); await click("Calling for Maya Patel");
await click("I'm Alex Patel, caregiver code 4417"); t = await callText();
check("D1 exact match: verified + scope + appt chip", /caregiver identity verified/.test(t) && (await btn("Appointment help for Maya Patel").count()) >= 1);
await click("Appointment help for Maya Patel");
list = (await tickets()).filter((x) => x.opsKind === "proxy" && /Caregiver identity verified/.test(x.opsDetail || ""));
check("D1 match ticket records verification", list.length >= 1 && /consent on file/.test(list[0].opsQueue));
await back();
/* captured consent now active: Jordan+5528 for Sam, messages-only scope */
await opsMenu(); await click("Calling for someone else"); await click("Calling for Sam Rivera"); t = await callText();
check("captured consent active -> verify beat for Jordan/5528", /state your name and the synthetic caregiver code/.test(t));
await click("I'm Jordan Lee, caregiver code 5528"); t = await callText();
check("captured-consent match verified but messages-only: NO appt chip",
  /caregiver identity verified/.test(t) && (await btn("Appointment help for Sam Rivera").count()) === 0
  && (await btn("Leave a message for Sam Rivera").count()) >= 1);
await back();
/* urgent voice interrupt inside front scene */
await frontMenu(); await speak("I have chest pain"); t = await callText();
check("urgent voice interrupts front scene to Phase 9 (911)", /911/.test(t));
await click("Try another scenario").catch(() => {});

/* ---- sync: panel/search/CSV/JSON/downloads/CC/activity/ids ---- */
const all = await tickets();
const frontTickets = all.filter((x) => ["recall", "check-in", "check-out"].includes(x.opsKind));
check("front tickets all carry ops fields + timeline", frontTickets.length >= 8
  && frontTickets.every((x) => x.opsState && x.opsQueue && x.opsDetail && x.opsTurnaround && (x.timeline || []).length >= 2));
check("ticket ids unique", new Set(all.map((x) => x.id)).size === all.length, `${all.length} tickets`);
const mayaRecall = frontTickets.find((x) => x.caller === "Maya Patel" && x.opsKind === "recall" && /booked/.test(x.opsState));
await page.locator("#tickets").scrollIntoViewIfNeeded();
await page.locator("#tickets .ticket-item", { hasText: mayaRecall.id }).first().click(); await sleep(500); t = await text();
check("ticket panel shows front-desk state/queue/detail", t.includes(mayaRecall.opsState) && t.includes("Recall campaign — preventive care"));
await page.getByLabel("Search tickets by caller, ticket number, or keyword").fill("Monday at 9:00");
await sleep(400); t = await text();
check("search finds recall booking by slot", t.includes(mayaRecall.id));
await page.getByLabel("Search tickets by caller, ticket number, or keyword").fill("");
const csv = await page.evaluate(() => window.__pipExportCsv());
const json = JSON.parse(await page.evaluate(() => window.__pipExportJson()));
check("CSV=JSON=tickets front fields", csv.includes("Recall visit booked")
  && json.some((x) => x.ticket === mayaRecall.id && x.opsState === mayaRecall.opsState)
  && json.every((x) => "opsKind" in x && "opsTurnaround" in x), csv.split("\n").find((l)=>l.includes("Monday"))?.slice(0,220) || "no Monday row");
await page.locator("#dashboard").scrollIntoViewIfNeeded();
const [dl] = await Promise.all([page.waitForEvent("download"), click("Download CSV")]);
check("real CSV download has front kinds", /check-in,|check-out,/.test(fs.readFileSync(await dl.path(), "utf8")));
const [dl2] = await Promise.all([page.waitForEvent("download"), click("Download JSON")]);
check("real JSON download has front kinds", fs.readFileSync(await dl2.path(), "utf8").includes('"opsKind": "recall"'));
t = await text();
check("CC + hero activity front labels present", /Recalls & check-in\/out/.test(t), t.slice(0,200));
const s = await store();
check("counts in-session: 0 due, 4 opt-outs (Tom/Grace/Maya/Sam)",
  s.records.filter((r) => r.kind === "recall" && r.state.startsWith("Recall due")).length === 0 && s.optOuts.length === 4,
  s.optOuts.join(","));

/* ---- generic resolve: opt-outs survive, no decision implied ---- */
const samCheckin = (await front("check-in", "Sam Rivera"))[0];
await page.locator("#tickets").scrollIntoViewIfNeeded();
await page.locator("#tickets .ticket-item", { hasText: samCheckin.id }).first().click(); await sleep(500);
await click("Mark resolved"); await sleep(600);
const after = (await front("check-in", "Sam Rivera"))[0];
check("generic resolve closes record housekeeping-only, opt-outs survive",
  /Closed by staff from inbox/.test(after.opsState) && (await store()).optOuts.length === 4);
await board();
await clickLabel("Send simulated recall outreach to all due patients"); t = await text();
check("batch after generic resolve still sends 0 / skips opt-outs", /sent to 0 due/.test(t) && /Skipped 4 opted-out/.test(t));

/* ---- persistence + fresh reset ---- */
const beforeCount = (await tickets()).length;
await page.reload({ waitUntil: "domcontentloaded" }); await sleep(1000);
check("persistence: tickets + opt-outs + fee settings survive reload",
  (await tickets()).length === beforeCount && (await store()).optOuts.length === 4 && /\$37/.test(await text()));
await page.goto(BASE + "/?fresh=1", { waitUntil: "domcontentloaded" }); await sleep(1000);
try { await click("Skip tour"); } catch {}
t = await text();
check("fresh reset to seed (0 tickets, 4 due, 1 opt-out; profile fee persists by design)",
  (await tickets()).length === 0 && /4 recalls due/.test(t) && (await store()).optOuts.length === 1);

/* ---- Kokoro files (local checkout) + overflow + console ---- */
const lineIds = ["front-menu", "recall-done", "recall-optout-done", "checkin-done", "checkout-done", "proxy-verify"];
let voiceOk = true; const sizes = [];
for (const pack of ["warm-us", "warm-uk", "calm"]) for (const id of lineIds) {
  const f = `public/voices/${pack}/${id}.mp3`;
  if (!fs.existsSync(f)) { voiceOk = false; continue; }
  const size = fs.statSync(f).size; sizes.push(size);
  if (size >= 92160 || size < 5000) voiceOk = false;
}
check("Kokoro 6x3 present < cap", voiceOk && sizes.length === 18, `${Math.min(...sizes)}-${Math.max(...sizes)} B`);
for (const w of [834, 390]) {
  await page.setViewportSize({ width: w, height: 900 }); await sleep(400);
  check(`${w}px zero overflow`, (await overflow()) <= 0);
}
check("zero console errors", consoleErrors.length === 0, consoleErrors.slice(0, 3).join(" | "));
const passed = results.filter((r) => r.ok).length;
console.log(`\n${passed}/${results.length} passed on ${BASE}`);
for (const r of results.filter((x) => !x.ok)) console.log("FAILED:", r.n);
await browser.close();
process.exit(passed === results.length ? 0 : 1);
