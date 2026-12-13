// Phase 10 fix-round probe: D1-D9 targeted regressions beyond the
// independent QA probe (legacy double-offer accept guard, Sam-call
// reset duplicate, no-show duplicate waiter, barrier+fee both
// orders, honest activity labels, stale-reminder counts).
// Headless, stubbed SpeechRecognition, external routes aborted.
// Run: node scripts/verify-phase10-fixround.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3198";
const results = []; const consoleErrors = [];
const check = (n, ok, d = "") => { results.push({ n, ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? " — " + d : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch();

async function freshPage() {
  const ctx = await browser.newContext({ timezoneId: "America/Toronto", viewport: { width: 1440, height: 950 } });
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
  await sleep(1200);
  for (let i = 0; i < 3; i++) {
    try { await page.getByRole("button", { name: /Skip tour/ }).first().click({ timeout: 1500 }); await sleep(300); break; }
    catch { await sleep(400); }
  }
  const h = {
    ctx, page,
    click: async (name) => { await page.getByRole("button", { name, exact: false }).first().click(); await sleep(450); },
    label: async (label) => { await page.getByLabel(label, { exact: false }).first().click(); await sleep(450); },
    text: () => page.evaluate(() => document.body.innerText),
    lcText: () => page.evaluate(() => document.querySelector("#lifecycle")?.innerText || ""),
    tickets: () => page.evaluate(() => window.__pipTickets()),
    store: () => page.evaluate(() => window.__pipLifecycle()),
    scrollLc: async () => { await page.locator("#lifecycle").scrollIntoViewIfNeeded(); await sleep(200); },
  };
  return h;
}

/* D1 legacy double pending offer: accepting one expires the other */
{
  const h = await freshPage(); await h.scrollLc();
  await h.label("Cancel appointment from reminder for Grace Liu");
  await h.page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("pip-lifecycle-v1"));
    const fri = s.appointments.find((x) => x.id === "fri-1100");
    fri.patient = null; fri.status = "open";
    s.offers.push({ id: "offer-legacy", apptId: "fri-1100", slotLabel: fri.slotLabel,
      waitId: "wait-elena", patient: "Elena Petrova", status: "pending" });
    localStorage.setItem("pip-lifecycle-v1", JSON.stringify(s));
  });
  await h.page.reload({ waitUntil: "domcontentloaded" }); await sleep(900); await h.scrollLc();
  check("D1 legacy setup: Elena holds 2 pending (injected)",
    (await h.store()).offers.filter((o) => o.status === "pending" && o.patient === "Elena Petrova").length === 2);
  await h.label("Accept backfill offer for Elena Petrova");
  const s = await h.store();
  const elenaBooked = s.appointments.filter((a) => a.patient === "Elena Petrova" &&
    (a.status === "booked" || a.status === "confirmed"));
  check("D1 accept expires other pending, no double-book",
    elenaBooked.length === 1 && !s.offers.some((o) => o.status === "pending" && o.patient === "Elena Petrova"),
    elenaBooked.map((a) => a.slotLabel).join(" + "));
  await h.ctx.close();
}

/* D1 second accept refused when entry no longer waiting */
{
  const h = await freshPage(); await h.scrollLc();
  await h.label("Cancel appointment from reminder for Grace Liu");
  await h.label("Accept backfill offer for Elena Petrova");
  await h.page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("pip-lifecycle-v1"));
    const fri = s.appointments.find((x) => x.id === "fri-1100");
    fri.patient = null; fri.status = "open"; fri.note = undefined;
    s.offers.push({ id: "offer-second", apptId: "fri-1100", slotLabel: fri.slotLabel,
      waitId: "wait-elena", patient: "Elena Petrova", status: "pending" });
    localStorage.setItem("pip-lifecycle-v1", JSON.stringify(s));
  });
  await h.page.reload({ waitUntil: "domcontentloaded" }); await sleep(900); await h.scrollLc();
  await h.label("Accept backfill offer for Elena Petrova");
  const s = await h.store(); const lc = await h.lcText();
  check("D1 second accept refused honestly, slot passes on",
    /no double-booking/.test(lc) &&
    s.appointments.find((a) => a.id === "fri-1100").patient !== "Elena Petrova" &&
    s.offers.find((o) => o.id === "offer-second").status === "expired",
    lc.match(/Elena Petrova is no longer[^.]*\./)?.[0] || "");
  await h.ctx.close();
}

/* D7 Sam-call cancel + reset + ticket change: no duplicate offer */
{
  const h = await freshPage();
  await h.click("Reschedule / cancel"); await h.click("Answer the call");
  await h.click("I need to change my appointment"); await h.click("Sam Rivera");
  await h.click("Cancel it, please"); await h.click("Yes, cancel it");
  try { await h.click("No callback needed"); } catch {}
  await h.click("Thank you!"); await sleep(600); await h.scrollLc();
  let s = await h.store();
  check("D7 setup: Sam call cancel offers Elena Fri11",
    s.offers.some((o) => o.status === "pending" && o.patient === "Elena Petrova" && o.apptId === "fri-1100"));
  await h.click("Reset simulated schedule"); await sleep(400);
  s = await h.store(); let tk = await h.tickets();
  const backfillBefore = tk.filter((x) => x.lifecycleKind === "backfill").length;
  check("D7 reset withdraws offer ticket, seed restored",
    s.offers.length === 0 && s.appointments.find((a) => a.id === "fri-1100").patient === "Sam Rivera" &&
    tk.some((x) => x.lifecycleKind === "backfill" && /Offer withdrawn/.test(x.lifecycleState || "")) &&
    !tk.some((x) => x.lifecycleKind === "backfill" && /Offer pending/.test(x.lifecycleState || "")));
  await h.page.getByLabel("Waitlist name, synthetic").fill("Reset Tester");
  await h.click("Join waitlist (simulated)"); await sleep(500);
  tk = await h.tickets(); s = await h.store();
  check("D7 post-reset ticket change files no duplicate offer",
    tk.filter((x) => x.lifecycleKind === "backfill").length === backfillBefore &&
    s.appointments.find((a) => a.id === "fri-1100").patient === "Sam Rivera" &&
    !s.offers.some((o) => o.status === "pending"));
  await h.ctx.close();
}

/* D4 no-show duplicate waiter + D5 barrier/fee both orders */
{
  const h = await freshPage(); await h.scrollLc();
  await h.label("Mark Elena Petrova Friday at 1:30 p.m. no-show simulated");
  await h.label("Add Elena Petrova to waitlist after no-show");
  const s = await h.store();
  check("D4 no-show->waitlist does not duplicate existing waiter",
    s.waitlist.filter((w) => w.patient === "Elena Petrova" && w.status === "waiting").length === 1 &&
    /already on the waitlist at position 1/.test(await h.lcText()));
  await h.label("Request fee review for Ruth Adler");
  await h.label("Barrier Feeling unwell for Ruth Adler");
  let tk = await h.tickets();
  const ruth = tk.find((x) => x.caller === "Ruth Adler" && x.lifecycleKind === "no-show");
  check("D5 unwell after fee: both visible, human, Nurse Alex",
    ruth.needsHuman && ruth.assignee === "Nurse Alex" && ruth.barrier === "Feeling unwell" &&
    /Fee review requested/.test(ruth.lifecycleState) && /Feeling unwell/.test(ruth.lifecycleState),
    `${ruth.assignee} ${ruth.lifecycleState}`);
  await h.label("Request fee review for Ruth Adler");
  tk = await h.tickets();
  const ruth2 = tk.find((x) => x.id === ruth.id);
  check("D5/D6 fee after unwell: Priya, barrier preserved, human",
    ruth2.needsHuman && /Priya/.test(ruth2.assignee) && ruth2.barrier === "Feeling unwell" &&
    /Fee review requested/.test(ruth2.lifecycleState));
  await h.ctx.close();
}

/* D8/D9 activity labels + stale reminder counts board = CC */
{
  const h = await freshPage(); await h.scrollLc();
  await h.label("Mark Sam Rivera Friday at 11:00 a.m. cancelled simulated");
  const t = await h.text(); const lc = await h.lcText();
  const act = await h.page.evaluate(() => document.querySelector(".activity-stack")?.innerText || "");
  check("D8 activity labels actual lifecycle event, no Call Answered",
    !/Call Answered|Call Transferred/.test(act) && /Backfill Offer Pending|Appointment Cancelled/.test(act),
    act.replace(/\n/g, " | ").slice(0, 200));
  check("D9 stale reminder excluded board + CC (2 pending)",
    /2 reminders pending/.test(lc) && /2 simulated reminders awaiting/.test(t.replace(/\s+/g, " ")),
    lc.match(/\d+ reminders? pending/)?.[0] || "");
  await h.ctx.close();
}

check("zero app console errors", consoleErrors.length === 0, consoleErrors.slice(0, 5).join(" | "));
await browser.close();
const passed = results.filter((r) => r.ok).length;
console.log(`\n${passed}/${results.length} passed`);
process.exit(passed === results.length ? 0 : 1);
