// Phase 10 fix-round-2 probe (defect F1): multiple in-call overlay
// actions in one call must not overwrite each other or the call
// ticket — every ordering of late / confirm / change, within and
// beyond grace, board-mixed, for Sam, Jordan and Maya.
// Headless, stubbed SpeechRecognition, external routes aborted.
// Run: node scripts/verify-phase10-fixround2.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3202";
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
  await sleep(1100);
  try { await page.getByRole("button", { name: /Skip tour/ }).first().click({ timeout: 1500 }); await sleep(300); } catch {}
  const h = {
    ctx, page,
    click: async (name) => { await page.getByRole("button", { name, exact: false }).first().click(); await sleep(450); },
    label: async (label) => { await page.getByLabel(label, { exact: false }).first().click(); await sleep(450); },
    lcText: () => page.evaluate(() => document.querySelector("#lifecycle")?.innerText || ""),
    tickets: () => page.evaluate(() => window.__pipTickets()),
    scrollLc: async () => { await page.locator("#lifecycle").scrollIntoViewIfNeeded(); await sleep(200); },
    top: async () => { await page.evaluate(() => window.scrollTo(0, 0)); await sleep(250); },
    latePending: async () => {
      const m = (await h.lcText()).match(/(\d+) late decisions? pending/);
      return m ? m[1] : "?";
    },
    sam: async () => {
      await h.click("Reschedule / cancel"); await h.click("Answer the call");
    },
    late: async (mins) => {
      await h.click("running late"); await h.click(`About ${mins} minutes`);
      await h.click("Back to my call");
    },
    confirm: async () => {
      await h.click("Confirm my appointment"); await h.click("Yes, I'll be there");
      await h.click("Back to my call");
    },
    change: async () => {
      await h.click("Confirm my appointment"); await h.click("I need to change it");
      await h.click("Back to my call");
    },
  };
  return h;
}
const dump = (tk) => JSON.stringify(tk.map((x) => [x.caller, x.lifecycleKind, x.lifecycleState, x.status, x.needsHuman]));
const lateTk = (tk, caller) => tk.filter((x) => x.caller === caller && x.lifecycleKind === "late");
const pending = (tk, caller) => lateTk(tk, caller).filter((x) => /Staff decision pending/.test(x.lifecycleState || ""));
const withinTk = (tk, caller) => lateTk(tk, caller).filter((x) => /Within grace/.test(x.lifecycleState || ""));
const confirmTk = (tk, caller) => tk.filter((x) => x.caller === caller && /Confirmed on the call/.test(x.lifecycleState || ""));
const changeTk = (tk, caller) => tk.filter((x) => x.caller === caller && /Change requested/.test(x.lifecycleState || ""));

/* 1. Sam late25 -> confirm (S10 ordering) */
{
  const h = await freshPage(); await h.sam(); await h.late(25); await h.confirm(); await h.scrollLc();
  const tk = await h.tickets();
  check("F1-01 late25->confirm: decision queued, confirm kept, caller intact",
    (await h.latePending()) === "1" && pending(tk, "Sam Rivera").length === 1
    && pending(tk, "Sam Rivera")[0].needsHuman === true
    && confirmTk(tk, "Sam Rivera").length === 1
    && tk.every((x) => x.caller === "Sam Rivera"), dump(tk));
  await h.ctx.close();
}
/* 2. Sam late25 -> change */
{
  const h = await freshPage(); await h.sam(); await h.late(25); await h.change(); await h.scrollLc();
  const tk = await h.tickets();
  check("F1-02 late25->change: decision queued, change needs human Priya",
    (await h.latePending()) === "1" && pending(tk, "Sam Rivera").length === 1
    && changeTk(tk, "Sam Rivera").length === 1 && changeTk(tk, "Sam Rivera")[0].needsHuman === true
    && /Priya/.test(changeTk(tk, "Sam Rivera")[0].assignee || "")
    && tk.every((x) => x.caller === "Sam Rivera"), dump(tk));
  await h.ctx.close();
}
/* 3. Sam late25 -> late5 (S5e ordering, no board step) */
{
  const h = await freshPage(); await h.sam(); await h.late(25); await h.late(5); await h.scrollLc();
  const tk = await h.tickets();
  check("F1-03 late25->late5: one ticket within grace, honest status, queue 0",
    tk.length === 1 && tk[0].caller === "Sam Rivera" && withinTk(tk, "Sam Rivera").length === 1
    && tk[0].needsHuman === false && !/staff decision/i.test(tk[0].status || "")
    && (await h.latePending()) === "0", dump(tk));
  await h.ctx.close();
}
/* 4. Sam late5 -> late25 */
{
  const h = await freshPage(); await h.sam(); await h.late(5); await h.late(25); await h.scrollLc();
  const tk = await h.tickets();
  check("F1-04 late5->late25: one ticket, decision queued, minutes 25",
    tk.length === 1 && pending(tk, "Sam Rivera").length === 1
    && tk[0].lateMinutes === 25 && tk[0].needsHuman === true
    && (await h.latePending()) === "1", dump(tk));
  await h.ctx.close();
}
/* 5. Sam late10 -> late25 -> late10 */
{
  const h = await freshPage(); await h.sam(); await h.late(10); await h.late(25); await h.late(10); await h.scrollLc();
  const tk = await h.tickets();
  check("F1-05 late10->late25->late10: one ticket ends within grace, queue 0",
    tk.length === 1 && withinTk(tk, "Sam Rivera").length === 1 && tk[0].lateMinutes === 10
    && tk[0].needsHuman === false && !/staff decision/i.test(tk[0].status || "")
    && (await h.latePending()) === "0", dump(tk));
  await h.ctx.close();
}
/* 6. Sam confirm -> late25 */
{
  const h = await freshPage(); await h.sam(); await h.confirm(); await h.late(25); await h.scrollLc();
  const tk = await h.tickets();
  check("F1-06 confirm->late25: confirm kept, decision queued",
    confirmTk(tk, "Sam Rivera").length === 1 && pending(tk, "Sam Rivera").length === 1
    && (await h.latePending()) === "1" && tk.every((x) => x.caller === "Sam Rivera"), dump(tk));
  await h.ctx.close();
}
/* 7. Sam confirm -> late5 */
{
  const h = await freshPage(); await h.sam(); await h.confirm(); await h.late(5); await h.scrollLc();
  const tk = await h.tickets();
  check("F1-07 confirm->late5: both kept, queue 0, no needs-human",
    confirmTk(tk, "Sam Rivera").length === 1 && withinTk(tk, "Sam Rivera").length === 1
    && (await h.latePending()) === "0" && tk.every((x) => !x.needsHuman), dump(tk));
  await h.ctx.close();
}
/* 8. Sam change -> late25 */
{
  const h = await freshPage(); await h.sam(); await h.change(); await h.late(25); await h.scrollLc();
  const tk = await h.tickets();
  check("F1-08 change->late25: change kept, decision queued",
    changeTk(tk, "Sam Rivera").length === 1 && changeTk(tk, "Sam Rivera")[0].needsHuman === true
    && pending(tk, "Sam Rivera").length === 1 && (await h.latePending()) === "1", dump(tk));
  await h.ctx.close();
}
/* 9. Sam change -> late5 (within report must not clear change needs-human) */
{
  const h = await freshPage(); await h.sam(); await h.change(); await h.late(5); await h.scrollLc();
  const tk = await h.tickets();
  check("F1-09 change->late5: change needs-human survives within report",
    changeTk(tk, "Sam Rivera").length === 1 && changeTk(tk, "Sam Rivera")[0].needsHuman === true
    && withinTk(tk, "Sam Rivera").length === 1 && (await h.latePending()) === "0", dump(tk));
  await h.ctx.close();
}
/* 10. Sam late5 -> confirm */
{
  const h = await freshPage(); await h.sam(); await h.late(5); await h.confirm(); await h.scrollLc();
  const tk = await h.tickets();
  check("F1-10 late5->confirm: within kept, confirm kept, caller intact",
    withinTk(tk, "Sam Rivera").length === 1 && confirmTk(tk, "Sam Rivera").length === 1
    && tk.every((x) => x.caller === "Sam Rivera") && (await h.latePending()) === "0", dump(tk));
  await h.ctx.close();
}
/* 11. Sam late5 -> change */
{
  const h = await freshPage(); await h.sam(); await h.late(5); await h.change(); await h.scrollLc();
  const tk = await h.tickets();
  check("F1-11 late5->change: within kept, change needs human",
    withinTk(tk, "Sam Rivera").length === 1 && changeTk(tk, "Sam Rivera").length === 1
    && changeTk(tk, "Sam Rivera")[0].needsHuman === true, dump(tk));
  await h.ctx.close();
}
/* 12. Sam confirm -> change */
{
  const h = await freshPage(); await h.sam(); await h.confirm(); await h.change(); await h.scrollLc();
  const tk = await h.tickets();
  check("F1-12 confirm->change: both kept, change needs human",
    confirmTk(tk, "Sam Rivera").length === 1 && changeTk(tk, "Sam Rivera").length === 1
    && changeTk(tk, "Sam Rivera")[0].needsHuman === true, dump(tk));
  await h.ctx.close();
}
/* 13. Sam change -> confirm */
{
  const h = await freshPage(); await h.sam(); await h.change(); await h.confirm(); await h.scrollLc();
  const tk = await h.tickets();
  check("F1-13 change->confirm: change needs-human survives confirm",
    changeTk(tk, "Sam Rivera").length === 1 && changeTk(tk, "Sam Rivera")[0].needsHuman === true
    && confirmTk(tk, "Sam Rivera").length === 1, dump(tk));
  await h.ctx.close();
}
/* 14. Sam confirm -> confirm, change -> change (exact repeats dedupe) */
{
  const h = await freshPage(); await h.sam(); await h.confirm(); await h.confirm(); await h.scrollLc();
  const tk = await h.tickets();
  check("F1-14 confirm->confirm: one ticket, no duplicate",
    tk.length === 1 && confirmTk(tk, "Sam Rivera").length === 1, dump(tk));
  await h.ctx.close();
}
{
  const h = await freshPage(); await h.sam(); await h.change(); await h.change(); await h.scrollLc();
  const tk = await h.tickets();
  check("F1-15 change->change: one ticket, no duplicate",
    tk.length === 1 && changeTk(tk, "Sam Rivera").length === 1, dump(tk));
  await h.ctx.close();
}
/* 16. Sam late25 -> confirm -> confirm (repeat dedupes vs separate ticket) */
{
  const h = await freshPage(); await h.sam(); await h.late(25); await h.confirm(); await h.confirm(); await h.scrollLc();
  const tk = await h.tickets();
  check("F1-16 late25->confirm->confirm: two tickets, queue still 1",
    tk.length === 2 && confirmTk(tk, "Sam Rivera").length === 1
    && pending(tk, "Sam Rivera").length === 1 && (await h.latePending()) === "1", dump(tk));
  await h.ctx.close();
}
/* 17. Sam late25 -> confirm -> late5 */
{
  const h = await freshPage(); await h.sam(); await h.late(25); await h.confirm(); await h.late(5); await h.scrollLc();
  const tk = await h.tickets();
  check("F1-17 late25->confirm->late5: late updates within, confirm kept, queue 0",
    tk.length === 2 && withinTk(tk, "Sam Rivera").length === 1
    && confirmTk(tk, "Sam Rivera").length === 1 && (await h.latePending()) === "0"
    && tk.every((x) => x.caller === "Sam Rivera"), dump(tk));
  await h.ctx.close();
}
/* 18. Board25 -> in-call confirm */
{
  const h = await freshPage(); await h.scrollLc();
  await h.label("Report Sam Rivera running 25 minutes late");
  await h.top(); await h.sam(); await h.confirm(); await h.scrollLc();
  const tk = await h.tickets();
  check("F1-18 board25->confirm: board decision queued, confirm caller Sam",
    pending(tk, "Sam Rivera").length === 1 && confirmTk(tk, "Sam Rivera").length === 1
    && (await h.latePending()) === "1", dump(tk));
  await h.ctx.close();
}
/* 19. Confirm -> board25 -> in-call late5 */
{
  const h = await freshPage(); await h.sam(); await h.confirm(); await h.scrollLc();
  await h.label("Report Sam Rivera running 25 minutes late");
  await h.top(); await h.late(5); await h.scrollLc();
  const tk = await h.tickets();
  check("F1-19 confirm->board25->late5: confirm kept, one late ticket within, queue 0",
    confirmTk(tk, "Sam Rivera").length === 1 && lateTk(tk, "Sam Rivera").length === 1
    && withinTk(tk, "Sam Rivera").length === 1 && (await h.latePending()) === "0", dump(tk));
  await h.ctx.close();
}
/* 20. Sam late25 -> staff override -> confirm */
{
  const h = await freshPage(); await h.sam(); await h.late(25); await h.scrollLc();
  await h.label("See Sam Rivera anyway staff override");
  await h.top(); await h.confirm(); await h.scrollLc();
  const tk = await h.tickets();
  check("F1-20 late25->override->confirm: queue 0, confirm kept, caller Sam",
    (await h.latePending()) === "0" && confirmTk(tk, "Sam Rivera").length === 1
    && tk.every((x) => x.caller === "Sam Rivera"), dump(tk));
  await h.ctx.close();
}
/* 21. Jordan booked: late25 -> confirm */
{
  const h = await freshPage();
  await h.click("New-patient booking"); await h.click("Answer the call");
  await h.click("I'd like to book a first visit"); await h.click("Jordan Lee");
  await h.click("A check-up — Thursday morning");
  await h.late(25); await h.confirm(); await h.scrollLc();
  const tk = await h.tickets();
  check("F1-21 Jordan late25->confirm: decision queued, confirm kept, caller intact",
    pending(tk, "Jordan Lee").length === 1 && confirmTk(tk, "Jordan Lee").length === 1
    && (await h.latePending()) === "1" && tk.every((x) => x.caller === "Jordan Lee"), dump(tk));
  await h.ctx.close();
}
/* 22. Jordan booked: change -> late5 */
{
  const h = await freshPage();
  await h.click("New-patient booking"); await h.click("Answer the call");
  await h.click("I'd like to book a first visit"); await h.click("Jordan Lee");
  await h.click("A check-up — Thursday morning");
  await h.change(); await h.late(5); await h.scrollLc();
  const tk = await h.tickets();
  check("F1-22 Jordan change->late5: change needs-human survives",
    changeTk(tk, "Jordan Lee").length === 1 && changeTk(tk, "Jordan Lee")[0].needsHuman === true
    && withinTk(tk, "Jordan Lee").length === 1 && (await h.latePending()) === "0", dump(tk));
  await h.ctx.close();
}
/* 23. Jordan late25 before booking -> book -> confirm */
{
  const h = await freshPage();
  await h.click("New-patient booking"); await h.click("Answer the call");
  await h.late(25);
  await h.click("I'd like to book a first visit"); await h.click("Jordan Lee");
  await h.click("A check-up — Thursday morning");
  await h.confirm(); await h.scrollLc();
  const tk = await h.tickets();
  check("F1-23 Jordan late25 pre-booking -> confirm: decision still queued",
    pending(tk, "Jordan Lee").length === 1 && confirmTk(tk, "Jordan Lee").length === 1
    && (await h.latePending()) === "1", dump(tk));
  await h.ctx.close();
}
/* 24. Maya late25 -> late5 */
{
  const h = await freshPage();
  await h.click("Missed appointment"); await h.click("Answer the call");
  await h.late(25); await h.late(5); await h.scrollLc();
  const tk = await h.tickets();
  check("F1-24 Maya late25->late5: one ticket within, caller intact, queue 0",
    tk.length === 1 && tk[0].caller === "Maya Patel" && withinTk(tk, "Maya Patel").length === 1
    && !/staff decision/i.test(tk[0].status || "") && (await h.latePending()) === "0", dump(tk));
  await h.ctx.close();
}
/* 25. Maya late5 -> late25 */
{
  const h = await freshPage();
  await h.click("Missed appointment"); await h.click("Answer the call");
  await h.late(5); await h.late(25); await h.scrollLc();
  const tk = await h.tickets();
  check("F1-25 Maya late5->late25: one ticket, decision queued",
    tk.length === 1 && pending(tk, "Maya Patel").length === 1
    && (await h.latePending()) === "1", dump(tk));
  await h.ctx.close();
}

check("Z zero app console errors (all contexts)", consoleErrors.length === 0,
  consoleErrors.slice(0, 5).join(" | "));
await browser.close();
const passed = results.filter((r) => r.ok).length;
console.log(`\n${passed}/${results.length} passed`);
process.exit(passed === results.length ? 0 : 1);
