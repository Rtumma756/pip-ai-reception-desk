// Phase 8 fix-round builder probe (D-1..D-7 + QA blocked items).
// Run: node scripts/verify-phase8-fixround.mjs [baseUrl]
// Headless, stubbed clock/timezone; no mic — voice via __pipMatchSpeech.
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3108";
const results = [];
const consoleErrors = [];
function check(name, ok, detail = "") {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`);
}
const browser = await chromium.launch();

async function newPage({ tz = "America/Toronto", fixed = "2026-12-11T15:08:00Z", seed = null, width = 1280 } = {}) {
  const ctx = await browser.newContext({ timezoneId: tz, viewport: { width, height: 900 } });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
  page.on("pageerror", (e) => consoleErrors.push("pageerror: " + e.message));
  await page.clock.install({ time: new Date(fixed) });
  await page.addInitScript((s) => {
    localStorage.setItem("pip-tour-seen-v1", "1");
    if (s) localStorage.setItem("pip-tickets-v1", JSON.stringify(s));
  }, seed);
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  return { ctx, page };
}
const tickets = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("pip-tickets-v1") || "[]"));
async function mayaToNegotiation(page) {
  await page.getByRole("button", { name: "Answer the call" }).click();
  for (const name of ["I missed my appointment", "Maya Patel", "It ends in 2 — 1042", "Thursday morning works", "Yes, that's perfect"])
    await page.getByRole("button", { name, exact: true }).click();
  await page.waitForTimeout(300);
}

/* ---- A: D-2 Kolkata device, Toronto morning + D-1 matcher + agree tap ---- */
{
  const { ctx, page } = await newPage({ tz: "Asia/Kolkata" }); // 20:38 IST = 10:08 EST
  const slots = await page.evaluate(() => window.__pipCallbackSlots());
  check("D-2 callbackSlots Kolkata device = Toronto today", slots[0].label.startsWith("Today · Fri, Dec 11 · 2:00 PM"), JSON.stringify(slots.map(s => s.label)));
  await mayaToNegotiation(page);
  const body = await page.locator("body").innerText();
  check("D-2 negotiation offer today on Kolkata device", body.includes("callback today at 3:00 p.m. Toronto time"));
  const cases = [
    ["tomorrow", null], ["tomorrow afternoon", null], ["today", null],
    ["yes tomorrow", null], ["tomorrow at three", null], ["today and tomorrow", null],
    ["tomorrow morning", "alt"], ["ten", "alt"], ["morning", "alt"],
    ["three", "agree"], ["today at three", "agree"], ["afternoon", "agree"],
    ["yes", "agree"], ["yes today works", "agree"], ["no callback needed", "decline"],
  ];
  for (const [spoken, want] of cases) {
    const got = await page.evaluate((s) => window.__pipMatchSpeech(s), spoken);
    const kind = got === null ? null : got.startsWith("Yes") ? "agree" : got.startsWith("No callback") ? "decline" : "alt";
    check(`D-1 matcher "${spoken}" -> ${want}`, kind === want, `got ${JSON.stringify(got)}`);
  }
  await page.getByRole("button", { name: /Yes — today at 3:00/ }).click();
  await page.getByRole("button", { name: "Thank you!", exact: true }).click();
  await page.waitForTimeout(400);
  const [t] = await tickets(page);
  check("D-1/D-2 agreed callback stored Toronto today 3pm in-call", t.callbackAt === "Today · Fri, Dec 11 · 3:00 PM (afternoon)" && t.callbackSource === "in-call" && t.callbackAgreedInCall === true && t.caseReference === "1042", JSON.stringify({ cb: t.callbackAt, src: t.callbackSource }));
  // open detail
  await page.locator(".ticket-item").first().click();
  await page.waitForTimeout(300);
  const detail = await page.locator(".ticket-detail").innerText();
  const tl0 = await page.locator(".timeline-list").innerText();
  check("D-3 detail timeline single callback event, no derived duplicate", tl0.includes("Callback agreed on the call") && !tl0.includes("Callback scheduled"), tl0.replace(/\n/g," | ").slice(0,200));
  check("D-6 review panel shows case reference 1042", /Case reference\s*\n?\s*1042/.test(detail));
  const csv = await page.evaluate(() => window.__pipExportCsv());
  const json = JSON.parse(await page.evaluate(() => window.__pipExportJson()));
  check("D-3 export timeline no derived duplicate", !csv.includes("Callback scheduled —") && json[0].timeline.filter(e => e.type.startsWith("callback-")).length === 1, JSON.stringify(json[0].timeline.map(e => e.type)));
  check("export agreed-in-call Yes/true", csv.includes(",Yes,") && json[0].callbackAgreedInCall === true);
  // staff note (QA blocked item)
  await page.locator(".note-form textarea").fill("Builder probe note");
  await page.getByRole("button", { name: "Add note", exact: true }).click();
  await page.waitForTimeout(300);
  const [t2] = await tickets(page);
  check("blocked item: staff-note save persists", (t2.notes || []).some(n => n.text === "Builder probe note"));
  // D-4 rapid approve-then-adjust + D-7 history preserved
  await page.getByRole("button", { name: "Mark reviewed" }).click();
  await page.getByRole("button", { name: "Approve slot / callback" }).click();
  await page.locator('[aria-label="Adjust callback time"] button').last().click(); // immediate, <1s
  await page.waitForTimeout(400);
  const tl = await page.locator(".timeline-list").innerText();
  check("D-4 rapid approve-then-adjust keeps real order", tl.indexOf("Slot approved by staff") > -1 && tl.indexOf("Slot approved by staff") < tl.indexOf("Callback adjusted by staff"), tl.replace(/\n/g, " | ").slice(0, 300));
  const [t3] = await tickets(page);
  const csv3 = await page.evaluate(() => window.__pipExportCsv());
  const json3 = JSON.parse(await page.evaluate(() => window.__pipExportJson()));
  check("D-7 adjust keeps agreed-in-call history, source staff-adjusted", t3.callbackAgreedInCall === true && t3.callbackSource === "staff-adjusted" && json3[0].callbackAgreedInCall === true && /,Yes,/.test(csv3));
  check("D-3 after adjust still no derived duplicate", !csv3.includes("Callback scheduled —"));
  await ctx.close();
}

/* ---- B: timezone/boundary matrix via callbackSlots + negotiation text ---- */
const matrix = [
  ["UTC", "2026-12-11T15:08:00Z", "Today · Fri, Dec 11 · 2:00 PM (afternoon)"],
  ["America/Toronto", "2026-12-11T15:08:00Z", "Today · Fri, Dec 11 · 2:00 PM (afternoon)"],
  ["Asia/Kolkata", "2026-12-11T19:29:00Z", "Today · Fri, Dec 11 · 4:00 PM (afternoon)"], // 14:29 EST: today slots past/too-soon
  ["Asia/Kolkata", "2026-12-12T05:00:00Z", "Today · Sat, Dec 12 · 10:00 AM (morning)"], // Toronto midnight
  ["UTC", "2026-03-08T06:30:00Z", "Today · Sun, Mar 8 · 10:00 AM (morning)"], // DST spring, 01:30 EST
  ["UTC", "2026-03-08T07:30:00Z", "Today · Sun, Mar 8 · 10:00 AM (morning)"], // 03:30 EDT
  ["UTC", "2026-11-01T05:30:00Z", "Today · Sun, Nov 1 · 10:00 AM (morning)"], // fall-back 01:30 EDT
  ["UTC", "2026-11-01T06:30:00Z", "Today · Sun, Nov 1 · 10:00 AM (morning)"], // 01:30 EST repeat
];
for (const [tz, fixed, want] of matrix) {
  const { ctx, page } = await newPage({ tz, fixed });
  const slots = await page.evaluate(() => window.__pipCallbackSlots());
  check(`D-2 slots ${tz} ${fixed}`, slots[0].label === want, slots[0].label);
  await ctx.close();
}
// negotiation boundary 14:29 vs 14:30 Toronto (Kolkata device)
for (const [fixed, want] of [["2026-12-11T19:29:00Z", "today"], ["2026-12-11T19:30:00Z", "tomorrow"]]) {
  const { ctx, page } = await newPage({ tz: "Asia/Kolkata", fixed });
  await mayaToNegotiation(page);
  const body = await page.locator("body").innerText();
  check(`D-2 negotiation boundary ${fixed} -> ${want}`, body.includes(`callback ${want} at 3:00 p.m. Toronto time`));
  if (want === "tomorrow") {
    for (const [spoken, kind] of [["today", null], ["tomorrow", null], ["three", "agree"], ["four", "alt"], ["afternoon", null], ["tomorrow at four", "alt"], ["today at three", null]]) {
      const got = await page.evaluate((s) => window.__pipMatchSpeech(s), spoken);
      const k = got === null ? null : got.startsWith("Yes") ? "agree" : "alt";
      check(`D-1 tomorrow-offer matcher "${spoken}" -> ${kind}`, k === kind, JSON.stringify(got));
    }
    // decline tap regression
    await page.getByRole("button", { name: "No callback needed" }).click();
    await page.getByRole("button", { name: "Thank you!", exact: true }).click();
    await page.waitForTimeout(300);
    const [t] = await tickets(page);
    check("decline tap: no callback invented", !t.callbackAt && t.status === "Resolved", t.status);
  }
  await ctx.close();
}

/* ---- C: D-5 approve-no-callback prefills scheduler + dashboard counts ---- */
{
  const seed = [{
    id: "PIP-1001", caller: "Maya Patel", scenario: "Missed appointment", need: "Rebook missed appointment",
    preferred: "Thursday morning", slot: "Thursday at 10:30 a.m.", callback: "—", outcome: "Rebooked",
    status: "Resolved", transcript: [], createdAt: "2026-12-11T14:00:00.000Z", caseReference: "1042",
    callbackPurpose: "Confirm the rebooked appointment", reviewState: "New",
  }, {
    id: "PIP-1002", caller: "Sam Rivera", scenario: "Reschedule / cancel", need: "Cancel appointment",
    preferred: "—", slot: "Cancelled — Friday at 11:00 a.m.", callback: "—", outcome: "Cancelled",
    status: "Cancelled", transcript: [], createdAt: "2026-12-11T14:05:00.000Z",
  }];
  const { ctx, page } = await newPage({ seed });
  const stats = await page.locator(".stat-card").allInnerTexts();
  check("blocked item: exact dashboard counts", JSON.stringify(stats.map(s => s.replace(/\s+/g, " ").trim())) === JSON.stringify(["2 Total calls", "0 Open", "0 Scheduled", "1 Resolved", "1 Cancelled"]), stats.join(" | "));
  await page.locator(".ticket-item").first().click();
  await page.waitForTimeout(300);
  const purposeInput = page.locator(".callback-purpose input").first();
  check("D-5 scheduler purpose before approve", (await purposeInput.inputValue()) === "Confirm the rebooked appointment", await purposeInput.inputValue());
  await page.getByRole("button", { name: "Mark reviewed" }).click();
  await page.getByRole("button", { name: "Approve slot / callback" }).click();
  await page.waitForTimeout(300);
  check("D-5 approve prefills scheduler with approved-slot purpose", (await purposeInput.inputValue()) === "Confirm the rebooked appointment · approved slot", await purposeInput.inputValue());
  // schedule with prefilled purpose; idempotent re-approve after adjust-slot
  await page.locator(".callback-scheduler .callback-chip").first().click();
  await page.waitForTimeout(300);
  let [t] = await tickets(page);
  check("D-5 scheduled callback carries approved purpose once", t.callbackPurpose === "Confirm the rebooked appointment · approved slot" && t.callbackSource === "post-call", t.callbackPurpose);
  await ctx.close();
}

/* ---- D: 390px overflow + console errors ---- */
{
  const { ctx, page } = await newPage({ width: 390 });
  await mayaToNegotiation(page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check("390px zero overflow at negotiation", overflow <= 0, String(overflow));
  await ctx.close();
}
/* ---- E: Phase 7 fold regression — handoff timeline order ---- */
{
  const { ctx, page } = await newPage({});
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.getByRole("button", { name: "Speak to a person" }).click();
  await page.getByRole("button", { name: /Yes, get someone/ }).click();
  await page.waitForTimeout(500);
  await page.locator(".ticket-item").first().click();
  await page.waitForTimeout(300);
  const tl = await page.locator(".timeline-list").innerText();
  check("Phase7 fold: inbound precedes handoff in timeline", tl.indexOf("Inbound call captured") > -1 && tl.indexOf("Inbound call captured") < tl.search(/handoff|Needs human|person/i), tl.replace(/\n/g, " | ").slice(0, 250));
  const [t] = await tickets(page);
  check("handoff routing R1 Nurse Alex, needsHuman", t.routedTo === "Nurse Alex" && t.needsHuman === true, JSON.stringify({ r: t.routedTo, rule: t.routingRule }));
  await ctx.close();
}
/* ---- F: alt tap regression ---- */
{
  const { ctx, page } = await newPage({});
  await mayaToNegotiation(page);
  await page.getByRole("button", { name: /Tomorrow at 10:00/ }).click();
  await page.getByRole("button", { name: "Thank you!", exact: true }).click();
  await page.waitForTimeout(300);
  const [t] = await tickets(page);
  check("alt tap stores tomorrow 10am in-call", t.callbackAt === "Tomorrow · Sat, Dec 12 · 10:00 AM (morning)" && t.callbackSource === "in-call", t.callbackAt);
  await ctx.close();
}
const realErrors = consoleErrors.filter(e => !/pip-demo\.gif|pip-mascot\.gif|Failed to load resource/.test(e));
check("zero in-app console/page errors", realErrors.length === 0, realErrors.join(" ; ").slice(0, 300));
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
await browser.close();
process.exit(failed.length ? 1 : 0);
