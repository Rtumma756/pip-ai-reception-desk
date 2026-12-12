// Headless builder verification for the PIP Phase 9 fix round
// (docs/QA-REPORT-PHASE9-INDEPENDENT.md D1/D2/D3).
// Run: node scripts/verify-phase9-fixround.mjs [baseUrl]
// No mic/speakers headless: spoken lines are judged by the exact
// on-screen text plus the recording URL the app requests (the
// generation script strings match app/safety.tsx verbatim), never
// by hearing audio.
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3100";
const results = [];
const consoleErrors = [];
const voiceRequests = [];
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
page.on("request", (r) => { if (r.url().includes("/voices/")) voiceRequests.push(r.url()); });
const btn = (name) => page.getByRole("button", { name, exact: false }).first();
const click = async (name) => { await btn(name).click(); await sleep(450); };
const text = () => page.evaluate(() => document.body.innerText);
const tickets = () => page.evaluate(() => window.__pipTickets());
async function toPicker() {
  await click("Try another scenario");
  await page.locator(".scenario-picker").waitFor({ state: "visible" });
}
async function pickScenario(name) {
  await page.locator(".scenario-card", { hasText: name }).click();
  await sleep(200);
}

const MENU = "If this could be an emergency, please hang up and call 911 now. I can't assess symptoms, and this demo cannot call for help.";
const L988 = "Call or text 988 — Suicide Crisis Helpline. If you might act, call 911. This demo cannot call.";
const POISON = "Call the Ontario Poison Centre: 1-800-268-9017. This demo cannot call.";

await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
try { await page.getByRole("button", { name: "Skip tour" }).click({ timeout: 6000 }); } catch { /* no tour */ }
await sleep(500);

/* --- D2/D3: urgent menu, 988, poison, 911 regression --- */
await click("Answer the call");
try { await click("Got it"); } catch { /* privacy already seen */ }
await click("This is urgent");
let t = await text();
check("D2 urgent menu exact spec line on screen", t.includes(MENU));
check("D2 urgent-menu recording requested", voiceRequests.some((u) => u.endsWith("/urgent-menu.mp3")), voiceRequests.at(-1));
await click("Thoughts of harming myself");
t = await text();
check("D3 988 exact line incl. demo cannot call", t.includes(L988));
check("D3 urgent-988 recording requested", voiceRequests.some((u) => u.endsWith("/urgent-988.mp3")));
await click("I'm safe — back to my call");
await click("This is urgent");
await click("Poisoning or overdose");
t = await text();
check("D3 poison exact line incl. demo cannot call", t.includes(POISON));
check("D3 urgent-poison recording requested", voiceRequests.some((u) => u.endsWith("/urgent-poison.mp3")));
await click("I'm safe — back to my call");
await click("This is urgent");
await click("Emergency — chest pain");
t = await text();
check("regression urgent 911 branch", t.includes("Hang up and call 911 now, or ask someone near you to call. This demo cannot call for help.") && t.includes("Priority: Urgent"));
let tk = await tickets();
check("urgent ticket single + URGENT + Nurse Alex", tk.length === 1 && tk[0].priority === "Urgent" && tk[0].needsHuman === true && tk[0].routedTo === "Nurse Alex", tk[0]?.status);
await click("I'm safe — back to my call");

/* --- D1: phone save -> re-save, single timeline event --- */
await click("I missed my appointment");
await page.getByLabel("Callback phone number, simulated and optional").fill("416-555-0199");
await click("Save number");
tk = await tickets();
const firstEvents = (tk[0].timeline ?? []).filter((e) => e.type === "phone-captured");
check("D1 first save: one phone event, number stored", tk[0].phoneNumber === "416-555-0199" && firstEvents.length === 1 && firstEvents[0].detail === "416-555-0199");
await sleep(1100);
await page.getByLabel("Callback phone number, simulated and optional").fill("(416) 555 0142");
await click("Save number");
tk = await tickets();
const phoneEvents = (tk[0].timeline ?? []).filter((e) => e.type === "phone-captured");
check("D1 re-save: still ONE phone event", phoneEvents.length === 1, JSON.stringify(phoneEvents));
check("D1 re-save: event detail + stored number updated", phoneEvents[0]?.detail === "416-555-0142" && tk[0].phoneNumber === "416-555-0142");
check("D1 re-save: event timestamp updated", !!phoneEvents[0]?.at && !!firstEvents[0]?.at && phoneEvents[0].at > firstEvents[0].at, `${firstEvents[0]?.at} -> ${phoneEvents[0]?.at}`);

/* --- Regression: Maya call completes --- */
await click("Maya Patel");
await click("It ends in 2 — 1042");
await click("Thursday morning works");
await click("Yes, that's perfect");
await page.locator(".chip", { hasText: "works" }).first().click(); await sleep(400);
await click("Thank you!");
t = await text();
tk = await tickets();
check("regression Maya call completes, urgent+phone preserved", (t.includes("You’re all set") || t.includes("You're all set")) && tk.length === 1 && tk[0].status === "Scheduled" && tk[0].priority === "Urgent" && tk[0].phoneNumber === "416-555-0142", tk[0]?.status);
check("D1 phone event still single after later beats", (tk[0].timeline ?? []).filter((e) => e.type === "phone-captured").length === 1);

/* --- Regression: identity gate fail --- */
await toPicker();
await pickScenario("Reschedule / cancel");
await click("Answer the call");
await click("My appointment details");
await page.getByLabel("Full name", { exact: true }).fill("Sam Rivera");
await page.getByLabel(/Case reference or synthetic code/).fill("9999");
await click("Verify (simulated)");
t = await text();
tk = await tickets();
check("regression identity fail: no disclosure, callback ticket", (t.includes("couldn't verify those details") || t.includes("couldn’t verify those details")) && !t.includes("an appointment on Friday at 11:00 a.m. is on file") && tk.at(-1).identityState === "failed" && tk.at(-1).routedTo === "Priya — Reception");
await click("Back to my call");
await click("I need to change my appointment");
await click("Sam Rivera");
await click("Cancel it, please");
await click("Yes, cancel it");
await click("Thank you!");

/* --- Regression: after-hours queue --- */
await toPicker();
await click("After hours (8:40 p.m.)");
await pickScenario("New-patient booking");
await click("Answer the call");
t = await text();
check("regression after-hours preamble", t.includes("clinic is closed in this simulated") && t.includes("Next business day by 10:00 a.m. Toronto time"));
await click("Leave a request for the morning queue");
await click("Continue my request");
await click("I'm a new patient");
await click("Jordan Lee");
await click("Something sooner, if possible");
await click("Yes, that's perfect");
await click("No callback needed");
await click("Thank you!");
tk = await tickets();
t = await text();
check("regression after-hours ticket in morning queue", tk.at(-1).afterHours === true && /10:00 a\.m\./.test(tk.at(-1).promisedWindow ?? "") && t.includes("Morning queue — after-hours requests") && t.includes(tk.at(-1).id));

/* --- Regression: Command Center figures --- */
const urgentCount = tk.filter((x) => x.priority === "Urgent").length;
check("regression CC figures + urgent count matches store", t.includes("Calls Today") && t.includes("Needs Attention") && t.includes(`${urgentCount} urgent`), `urgent=${urgentCount}`);

/* --- 390px urgent scene --- */
await toPicker();
await click("Open hours");
await pickScenario("Missed appointment");
await page.setViewportSize({ width: 390, height: 844 });
await click("Answer the call");
await click("This is urgent");
await sleep(400);
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
t = await text();
check("390px zero overflow, D2 line visible", overflow <= 0 && t.includes("I can't assess symptoms"), `overflow=${overflow}`);

const appErrors = consoleErrors.filter((e) => !/ERR_TUNNEL|ERR_NAME_NOT_RESOLVED/.test(e));
check("zero app console errors", appErrors.length === 0, appErrors.slice(0, 3).join(" | "));
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
await browser.close();
process.exit(failed.length ? 1 : 0);
