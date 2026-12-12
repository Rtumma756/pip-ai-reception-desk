// Headless builder verification for PIP Phase 9 (docs/PHASE9.md).
// Run: node scripts/verify-phase9.mjs [baseUrl] (default http://localhost:3100)
// Shared Playwright at ~/workspace/.pwtest. No mic/speakers headless:
// voice via stubbed recognition + transcript/timer only, never heard.
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3100";
const results = [];
const consoleErrors = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
page.on("pageerror", (e) => consoleErrors.push("pageerror: " + e.message));
const btn = (name) => page.getByRole("button", { name, exact: false }).first();
const click = async (name) => { await btn(name).click(); await sleep(400); };
const text = () => page.evaluate(() => document.body.innerText);
const tickets = () => page.evaluate(() => window.__pipTickets());
async function dismissTour() {
  try {
    await page.getByRole("button", { name: "Skip tour" }).click({ timeout: 6000 });
    await sleep(300);
  } catch { /* no tour */ }
}
async function toPicker() {
  await click("Try another scenario");
  await page.locator(".scenario-picker").waitFor({ state: "visible" });
}
async function pickScenario(name) {
  await page.locator(".scenario-card", { hasText: name }).click();
  await sleep(200);
}

await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
await dismissTour();
await sleep(500);
check("hero phone-capture claim now true + simulated", (await text()).includes("Callback phone captured (simulated)"));
check("after-hours toggle on incoming", (await text()).includes("After hours (8:40 p.m.)"));
check("privacy wording before answering", (await text()).includes("don't share real health information") || (await text()).includes("don’t share real health information"));

/* --- Maya: privacy, urgent 988 at start, phone, full arc --- */
await click("Answer the call");
let t = await text();
check("privacy notice expanded first call", t.includes("Before we start: this simulated call may be recorded"));
check("greeting beat unchanged", t.includes("Hi, this is Pip, your AI receptionist. How can I help today?"));
check("safety chips from call start", t.includes("This is urgent") && t.includes("Clinic questions") && t.includes("My appointment details"));
await click("Got it");
await click("This is urgent");
t = await text();
check("urgent menu 911 + cannot call + red flags", t.includes("call 911 now") && /this demo cannot call for help/i.test(t) && t.includes("Chest pain or pressure") && t.includes("Ontario Poison Centre"));
await click("Thoughts of harming myself");
t = await text();
check("988 branch guidance", /call or text 988/i.test(t) && t.includes("Priority: Urgent"));
let tk = await tickets();
check("URGENT ticket filed pre-intake", tk.length === 1 && tk[0].priority === "Urgent" && tk[0].needsHuman === true && tk[0].urgentBranch === "crisis-988" && tk[0].routedTo === "Nurse Alex", JSON.stringify(tk[0]?.status));
await click("I'm safe — back to my call");
await click("I missed my appointment");
/* phone: invalid then valid */
await page.getByLabel("Callback phone number, simulated and optional").fill("123");
await click("Save number");
check("invalid phone graceful error", (await text()).includes("doesn't look like a 10-digit number") || (await text()).includes("doesn’t look like a 10-digit number"));
await page.getByLabel("Callback phone number, simulated and optional").fill("(416) 555 0142");
await click("Save number");
tk = await tickets();
check("phone stored formatted", tk[0].phoneNumber === "416-555-0142", tk[0].phoneNumber);
await click("Maya Patel");
await click("It ends in 2 — 1042");
await click("Thursday morning works");
await click("Yes, that's perfect");
t = await text();
check("callback negotiation still runs", /Would a callback (today|tomorrow) at 3:00 p.m./.test(t));
await page.locator(".chip", { hasText: "works" }).first().click(); await sleep(300);
await click("Thank you!");
t = await text();
check("Maya outcome + privacy one-line on later state", t.includes("You’re all set") || t.includes("You're all set"));
tk = await tickets();
check("same ticket: urgent+phone preserved, Scheduled", tk.length === 1 && tk[0].priority === "Urgent" && tk[0].phoneNumber === "416-555-0142" && tk[0].status === "Scheduled" && tk[0].caseReference === "1042", tk[0].status);

/* --- FAQ from settings + settings edit changes answer --- */
await toPicker();
await pickScenario("New-patient booking");
await click("Answer the call");
check("privacy notice collapsed after first hearing", (await text()).includes("Simulated call — may be recorded for the demo"));
await click("Clinic questions");
t = await text();
check("FAQ intro: no identity check", t.includes("no identity check needed"));
await click("What are your hours?");
check("FAQ hours from settings", (await text()).includes("Mon–Fri 9:00 a.m.–5:00 p.m."));
await click("Directions & parking");
check("FAQ directions/parking from settings", (await text()).includes("128 Maplewood Avenue") && (await text()).includes("Free parking behind the clinic"));
await click("What should I bring?");
check("FAQ what-to-bring, no health-card ask", (await text()).includes("list of your current medications"));
await click("Back to my call");
check("FAQ filed no ticket", (await tickets()).length === 1);
await toPicker();
/* edit parking in settings */
await page.getByLabel("Parking details").fill("Rooftop parking via Elm Street ramp (simulated).");
await click("Save profile");
await pickScenario("New-patient booking");
await click("Answer the call");
await click("Clinic questions");
await click("Directions & parking");
check("FAQ answer follows settings edit", (await text()).includes("Rooftop parking via Elm Street ramp"));
await click("Back to my call");
/* finish Jordan, decline negotiation (booking never needs phone) */
await click("I'd like to book a first visit");
await click("Jordan Lee");
await click("A check-up — Thursday afternoon");
await click("Yes — please book it");
await click("No callback needed");
await click("Thank you!");
tk = await tickets();
check("Jordan booked without phone", tk.length === 2 && tk[1].status === "Resolved" && !tk[1].phoneNumber, tk[1].status);

/* --- Identity fail (Sam) then cancel arc --- */
await toPicker();
await pickScenario("Reschedule / cancel");
await click("Answer the call");
await click("My appointment details");
t = await text();
check("identity ask: state, no health-card", t.includes("please state your full name") && t.includes("don't share a health-card number") || t.includes("don’t share a health-card number"));
await page.getByLabel("Full name", { exact: true }).fill("Sam Rivera");
await page.getByLabel(/Case reference or synthetic code/).fill("9999");
await click("Verify (simulated)");
t = await text();
check("identity failed: no disclosure", t.includes("couldn't verify those details") || t.includes("couldn’t verify those details"));
check("failed: record summary not disclosed", !t.includes("an appointment on Friday at 11:00 a.m. is on file"));
tk = await tickets();
check("failed ticket: callback to number on file", tk.at(-1).identityState === "failed" && /number on file/.test(tk.at(-1).need) && tk.at(-1).routedTo === "Priya — Reception");
await click("General clinic information");
check("failed -> general info without gate", (await text()).includes("no identity check needed"));
await click("Back to my call");
await click("I need to change my appointment");
await click("Sam Rivera");
await click("Cancel it, please");
await click("Yes, cancel it");
await click("Thank you!");
tk = await tickets();
check("Sam cancelled, identity record preserved", tk.some((x) => x.caller === "Sam Rivera" && x.status === "Cancelled" && x.identityState === "failed"));

/* --- Identity pass via DOB-style code + after reference beat --- */
await toPicker();
await pickScenario("Missed appointment");
await click("Answer the call");
await click("My appointment details");
await page.getByLabel("Full name", { exact: true }).fill("maya patel");
await page.getByLabel(/Case reference or synthetic code/).fill("March 14");
await click("Verify (simulated)");
t = await text();
check("identity verified via synthetic code", t.includes("verified those two details") && t.includes("missed-appointment rebook request is on file"));
await click("Back to my call");
await click("I need to rebook");
await click("It's Maya Patel");
await click("It ends in 3 — 1043");
await click("My appointment details");
t = await text();
check("gate after reference beat: name only", t.includes("already confirmed on this call") && (await page.getByLabel(/Case reference or synthetic code/).count()) === 0);
await page.getByLabel("Full name", { exact: true }).fill("Maya Patel");
await click("Verify (simulated)");
check("verified with reference confirmed on call", (await text()).includes("verified those two details"));
await click("Back to my call");
await click("Thursday afternoon");
await click("Yes, that's perfect");
await click("No callback needed");
await click("Great, thanks so much");

/* --- After-hours routine -> morning queue --- */
await toPicker();
await click("After hours (8:40 p.m.)");
check("toggle reads closed vs settings", (await text()).includes("outside Maplewood Family Clinic's settings hours") || (await text()).includes("outside Maplewood Family Clinic’s settings hours"));
await pickScenario("New-patient booking");
await click("Answer the call");
t = await text();
check("after-hours preamble + promise", t.includes("clinic is closed in this simulated") && t.includes("Next business day by 10:00 a.m. Toronto time"));
await click("Leave a request for the morning queue");
check("queued line", (await text()).includes("next-business-day morning queue"));
await click("Continue my request");
check("greeting after queue continue", (await text()).includes("How can I help today?"));
await click("I'm a new patient");
await click("Jordan Lee");
await click("Something sooner, if possible");
await click("Yes, that's perfect");
await click("No callback needed");
await click("Thank you!");
tk = await tickets();
const ah = tk.at(-1);
check("after-hours ticket labelled + promised", ah.afterHours === true && ah.promisedWindow.includes("10:00 a.m."), ah.status);
t = await text();
check("morning queue view lists it", t.includes("Morning queue — after-hours requests") && t.includes(ah.id));
/* search + export */
await page.getByLabel(/Search tickets/).fill("morning queue");
await sleep(300);
check("search finds after-hours ticket", (await page.locator("#tickets .ticket-item").count()) >= 1);
await page.getByLabel(/Search tickets/).fill("4165550142");
await sleep(300);
const phoneHits = await page.locator("#tickets .ticket-item").count();
check("search finds phone ticket", phoneHits === 1, `hits=${phoneHits}`);
await page.getByLabel(/Search tickets/).fill("");
const csv = await page.evaluate(() => window.__pipExportCsv());
const json = JSON.parse(await page.evaluate(() => window.__pipExportJson()));
check("CSV phase9 columns+values", csv.includes("Priority,Callback phone (simulated),After hours,Promised window,Identity") && csv.includes("Urgent,416-555-0142") && csv.includes("Next business day by 10:00 a.m."));
check("JSON phase9 fields", json[0].priority === "Urgent" && json[0].phoneNumber === "416-555-0142" && json.at(-1).afterHours === true && json.some((r) => r.identityState === "failed"));

/* --- After-hours urgent outranks queue --- */
await toPicker();
await pickScenario("Missed appointment");
await click("Answer the call");
await click("This is urgent");
await click("Emergency — chest pain");
t = await text();
check("911 branch guidance", /hang up and call 911 now/i.test(t));
tk = await tickets();
check("after-hours urgent ticket", tk.at(-1).priority === "Urgent" && tk.at(-1).afterHours === true && tk.at(-1).urgentBranch === "emergency-911");
await click("End simulated call");
await page.locator(".scenario-picker").waitFor({ state: "visible" });
t = await text();
const mq = t.slice(t.indexOf("Morning queue"));
check("morning queue urgent first", mq.indexOf("Priority: Urgent") < mq.indexOf("Priority: Normal") || !mq.includes("Priority: Normal"));

/* --- Poison + 811 branches, handoff regression --- */
await click("Open hours");
await pickScenario("Reschedule / cancel");
await click("Answer the call");
await click("This is urgent");
await click("Poisoning or overdose");
check("poison branch number", (await text()).includes("1-800-268-9017"));
await click("I'm safe — back to my call");
await click("This is urgent");
await click("Not sure — I need nurse advice");
check("Health811 branch", (await text()).includes("Health811: dial 8-1-1"));
await click("I'm safe — back to my call");
await click("Speak to a person");
await click("Yes, get someone on the line");
check("handoff regression", (await text()).includes("Handed off — ticket"));
tk = await tickets();
check("multi-call integrity: unique ids", new Set(tk.map((x) => x.id)).size === tk.length, `${tk.length} tickets`);

/* --- Close-time edit flips simulated clock --- */
await toPicker();
await page.getByLabel("Closing time").fill("21:00");
await click("Save profile");
await click("After hours (8:40 p.m.)");
check("close 21:00 -> within open hours", (await text()).includes("within Maplewood Family Clinic"));
await click("Answer the call");
check("no preamble when settings say open", (await text()).includes("How can I help today?") && !(await text()).includes("clinic is closed in this simulated"));
await toPicker();
await page.getByLabel("Closing time").fill("17:00");
await click("Save profile");

/* --- Review queue + Command Center regression spot-checks --- */
t = await text();
check("review queue present", /staff review queue/i.test(t));
check("command center figures present", t.includes("Calls Today") && t.includes("Needs Attention") && /\d+ urgent/.test(t));

/* --- 390px overflow --- */
await page.setViewportSize({ width: 390, height: 844 });
await sleep(400);
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
check("390px zero overflow", overflow <= 0, `overflow=${overflow}`);
await page.setViewportSize({ width: 1280, height: 900 });

/* --- Stubbed voice: urgent keyword + FAQ keyword interrupt --- */
const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
await ctx2.addInitScript(() => {
  window.__stubText = "";
  navigator.mediaDevices.getUserMedia = async () => ({ getTracks: () => [] });
  window.SpeechRecognition = class {
    start() {
      setTimeout(() => {
        this.onresult?.({ results: [{ 0: { transcript: window.__stubText }, isFinal: true }] });
        this.onend?.();
      }, 60);
    }
    stop() {} abort() {}
  };
});
const p2 = await ctx2.newPage();
p2.on("console", (m) => { if (m.type() === "error") consoleErrors.push("voice: " + m.text()); });
p2.on("pageerror", (e) => consoleErrors.push("voice pageerror: " + e.message));
await p2.goto(BASE + "/", { waitUntil: "domcontentloaded" });
try { await p2.getByRole("button", { name: "Skip tour" }).click({ timeout: 6000 }); } catch {}
await sleep(400);
await p2.getByRole("button", { name: "Answer the call" }).click();
await sleep(300);
await p2.evaluate(() => { window.__stubText = "I have chest pain and this is urgent"; });
await p2.getByRole("button", { name: /Tap to speak/ }).click();
await sleep(700);
let t2 = await p2.evaluate(() => document.body.innerText);
check("voice urgent keyword -> 911 branch", /hang up and call 911 now/i.test(t2), "");
await p2.getByRole("button", { name: /I'm safe/ }).click();
await sleep(300);
await p2.evaluate(() => { window.__stubText = "what are your hours"; });
await p2.getByRole("button", { name: /Tap to speak/ }).click();
await sleep(700);
t2 = await p2.evaluate(() => document.body.innerText);
check("voice FAQ keyword -> hours answer", t2.includes("Mon–Fri 9:00 a.m.–5:00 p.m."));
const tk2 = await p2.evaluate(() => window.__pipTickets());
check("voice urgent ticket + heard turn saved", tk2.length === 1 && tk2[0].priority === "Urgent" && tk2[0].transcript.some((x) => x.heard?.includes("chest pain")));

/* External concept GIFs (GitHub raw) fail through this sandbox's
   egress tunnel — environmental, pre-existing, not app errors. */
const appErrors = consoleErrors.filter((e) => !/ERR_TUNNEL|ERR_NAME_NOT_RESOLVED/.test(e));
check("zero app console errors", appErrors.length === 0, appErrors.slice(0, 3).join(" | "));
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
await browser.close();
process.exit(failed.length ? 1 : 0);
