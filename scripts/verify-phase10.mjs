// Phase 10 builder probe: appointment lifecycle completion.
// Headless, stubbed SpeechRecognition, external routes aborted.
// Run: node scripts/verify-phase10.mjs [baseUrl]
import { createRequire } from "node:module";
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
const store = () => page.evaluate(() => window.__pipLifecycle());
const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const apptOf = async (id) => (await store()).appointments.find((a) => a.id === id);
const speak = async (phrase) => {
  await page.evaluate((p) => { window.__nextPhrase = p; }, phrase);
  await click("Tap to speak"); await sleep(500);
};

await page.goto(BASE + "/?fresh=1", { waitUntil: "domcontentloaded" });
await sleep(900);
try { await click("Skip tour"); } catch { /* seen */ }
let t = await text();
check("lifecycle section + simulated labels", /Appointment lifecycle/.test(t) && /no real SMS, email or calls are sent/.test(t));
check("seeded board + waitlist fair order", /Sam Rivera/.test(t) && /#1 Elena Petrova/.test(t) && /#2 Chris Novak/.test(t));
check("reminders inbox seeded pending", /Nadia Hassan — Thursday at 9:00/.test(t) && /Grace Liu — Friday at 9:30/.test(t));
check("grace rule stated", /grace: up to 10 minutes/i.test(t));
check("command center lifecycle summary", /Appointment lifecycle \(simulated\)/.test(t) && /backfill offers? pending/.test(t));
check("desktop 1440 zero overflow", (await overflow()) <= 0);

/* Confirm-none overlay (Maya, nothing booked yet) + abandon */
await click("Answer the call");
try { await click("Got it"); } catch { /* seen */ }
await click("Confirm my appointment");
t = await text();
check("confirm-none line exact", t.includes("I don't see a booked appointment on this call yet. We can book one together, or staff can check for you."));
check("confirm-none files no ticket", (await tickets()).length === 0);
await click("Book one together");
check("abandon returns to beat", /I missed my appointment/.test(await text()));
await click("Try another scenario");

/* Reminder confirm (Nadia) */
await page.locator("#lifecycle").scrollIntoViewIfNeeded();
await clickLabel("Confirm reminder for Nadia Hassan");
let list = await tickets();
check("reminder confirm ticket resolved+lifecycle", list.some((x) => x.caller === "Nadia Hassan" && x.status === "Resolved" && x.lifecycleKind === "reminder"));
check("board Nadia confirmed", (await apptOf("thu-0900")).status === "confirmed");
check("answered reminder has no buttons (double-tap safe)",
  (await page.getByLabel("Confirm reminder for Nadia Hassan").count()) === 0);

/* Reminder reschedule (Grace) with abandon, then move -> backfill */
await clickLabel("Reschedule reminder for Grace Liu");
await click("Keep my appointment");
check("reschedule abandon keeps slot", (await apptOf("fri-0930")).patient === "Grace Liu");
await clickLabel("Reschedule reminder for Grace Liu");
await clickLabel("Move Grace Liu to Thursday at 3:30 p.m.");
check("Grace moved to Thu 3:30", (await apptOf("thu-1530")).patient === "Grace Liu");
let s = await store();
check("freed Fri 9:30 offered to Elena (fair order)", s.offers.some((o) => o.status === "pending" && o.patient === "Elena Petrova" && o.slotLabel === "Friday at 9:30 a.m."));
t = await text();
check("keep-later-until-accepted stated", /later appointment \(Friday at 1:30 p\.m\.\) stays booked until they accept/.test(t));
check("offer expiry stated", /expires after 15 simulated minutes/.test(t));

/* Decline -> next; expire -> rests open; offer again; accept chain */
await clickLabel("Decline backfill offer for Elena Petrova");
s = await store();
check("decline passes offer to Chris", s.offers.some((o) => o.status === "pending" && o.patient === "Chris Novak"));
check("decliner keeps waitlist place", s.waitlist.find((w) => w.patient === "Elena Petrova").status === "waiting"
  && /#1 Elena Petrova/.test(await text()));
await clickLabel("Simulate offer expiry for Chris Novak");
s = await store();
check("expiry leaves slot open, no pending offer", (await apptOf("fri-0930")).status === "open"
  && !s.offers.some((o) => o.status === "pending"));
await clickLabel("Offer Friday at 9:30 a.m. to waitlist");
s = await store();
check("offer-again fresh round to Elena", s.offers.some((o) => o.status === "pending" && o.patient === "Elena Petrova"));
await clickLabel("Accept backfill offer for Elena Petrova");
check("Elena accepted Fri 9:30", (await apptOf("fri-0930")).patient === "Elena Petrova");
s = await store();
check("later slot freed + offered to Chris (chain)", (await apptOf("fri-1330")).status === "open"
  && s.offers.some((o) => o.status === "pending" && o.patient === "Chris Novak" && o.slotLabel === "Friday at 1:30 p.m."));
await clickLabel("Accept backfill offer for Chris Novak");
check("Chris accepted Fri 1:30, Mon open", (await apptOf("fri-1330")).patient === "Chris Novak"
  && (await apptOf("mon-1000")).status === "open");
list = await tickets();
check("backfill tickets scheduled+lifecycle", list.filter((x) => x.lifecycleKind === "backfill" && x.status === "Scheduled").length >= 2);

/* Waitlist join / duplicate / leave */
await page.getByLabel("Waitlist name, synthetic").fill("Alex Morgan");
await click("Join waitlist (simulated)");
check("join waitlist position 1", /#1 Alex Morgan/.test(await text()));
await page.getByLabel("Waitlist name, synthetic").fill("Alex Morgan");
await click("Join waitlist (simulated)");
check("duplicate join refused", /already on the waitlist/.test(await text())
  && (await store()).waitlist.filter((w) => w.patient === "Alex Morgan" && w.status === "waiting").length === 1);
await clickLabel("Remove Alex Morgan from waitlist");
check("leave waitlist", !(await store()).waitlist.some((w) => w.patient === "Alex Morgan" && w.status === "waiting"));

/* Join Mia, then Sam call: confirm overlay voice clarify + confirm,
   late overlay voice beyond grace, staff override, then cancel ->
   Fri freed -> offer Mia -> accept; Sam reminder stale. */
await page.getByLabel("Waitlist name, synthetic").fill("Mia Chen");
await click("Join waitlist (simulated)");
await page.evaluate(() => window.scrollTo(0, 0));
await click("Reschedule / cancel");
await click("Answer the call");
await click("Confirm my appointment");
t = await text();
check("confirm ask names Fri 11 slot", /booked for Friday at 11:00/.test(t), (t.match(/.{0,30}booked.{0,90}/g)||[]).join(" || "));
await speak("yes but actually no, cancel it");
t = await text();
check("non-whitelist voice clarifies, overlay stays", /didn't match any reply/.test(t) && /Yes, I'll be there/.test(t));
await click("What should I bring?");
check("what-to-bring from settings", /Please bring:/.test(await text()));
await click("Back to my call");
await click("Confirm my appointment");
await speak("Yes, I'll be there");
t = await text();
check("exact chip voice confirms + done line", t.includes("Perfect — you're confirmed. A simulated reminder will appear in your reminder inbox the day before."));
check("board Sam confirmed", (await apptOf("fri-1100")).status === "confirmed");
await click("Back to my call");
await click("running late");
t = await text();
check("late ask line + grace stated", t.includes("Thanks for letting us know you're running late. How many minutes away are you?")
  && /Grace period: 10 minutes/.test(t));
await speak("About twenty-five minutes away");
t = await text();
check("late beyond line exact", t.includes("That's past the grace period, so the front desk will decide."));
list = await tickets();
const lateTicket = list.find((x) => x.lifecycleKind === "late" && x.caller === "Sam Rivera");
check("late staff-decision ticket needs human", !!lateTicket && lateTicket.needsHuman === true && lateTicket.lateMinutes === 25);
await click("Back to my call");
/* finish Sam cancel branch */
await click("I need to change my appointment");
await click("Sam Rivera");
await click("Cancel it, please");
await click("Yes, cancel it");
await click("Thank you!");
await sleep(600);
s = await store();
check("Sam cancel frees Fri 11 + offers Mia", (await apptOf("fri-1100")).status === "open"
  && s.offers.some((o) => o.status === "pending" && o.patient === "Mia Chen"));
t = await text();
check("Sam reminder now stale, no action", /appointment already changed — no action needed/.test(t));
await page.locator("#lifecycle").scrollIntoViewIfNeeded();
/* Phase 11 G1: cancelling withdrew the pending late decision, so
   there is no staff override left to click — queue and ticket agree. */
list = await tickets();
check("G1 late decision withdrawn on cancel (Phase 11)", /Late decision withdrawn/.test(list.find((x) => x.id === lateTicket.id).lifecycleState)
  && list.find((x) => x.id === lateTicket.id).needsHuman === false
  && (await page.getByLabel("See Sam Rivera anyway staff override").count()) === 0);
await clickLabel("Accept backfill offer for Mia Chen");
check("Mia backfilled Fri 11", (await apptOf("fri-1100")).patient === "Mia Chen");

/* Late board paths: within grace, beyond -> rebook, beyond -> waitlist */
await clickLabel("Report Tom Becker running 8 minutes late");
list = await tickets();
check("within-grace late ticket", list.some((x) => x.caller === "Tom Becker" && x.lifecycleState === "Within grace (simulated)"));
await clickLabel("Report Tom Becker running 25 minutes late");
await clickLabel("Rebook Tom Becker after late arrival");
s = await store();
check("late rebook moves Tom to open slot", s.appointments.some((a) => a.patient === "Tom Becker" && a.id !== "thu-1130"));
await clickLabel("Report Grace Liu running 25 minutes late");
await clickLabel("Add Grace Liu to waitlist after late arrival");
check("late waitlist decision", (await store()).waitlist.some((w) => w.patient === "Grace Liu" && w.status === "waiting"));

/* No-show: Ruth barrier + fee review + rebook; Nadia unwell + decline */
await clickLabel("Barrier Transport for Ruth Adler");
await clickLabel("Request fee review for Ruth Adler");
t = await text();
check("fee review human-decides wording", /staff decide; PIP doesn't decide or charge/.test(t));
list = await tickets();
check("fee review ticket needs human, no amount", list.some((x) => x.caller === "Ruth Adler" && x.needsHuman
  && /fee review/i.test(x.outcome) && !/\$\d/.test(x.outcome)));
await clickLabel("Rebook Ruth Adler after no-show");
await clickLabel("Rebook Ruth Adler to");
check("Ruth rebooked to an open slot", (await store()).appointments.some((a) => a.patient === "Ruth Adler" && a.status === "booked"));
await clickLabel("Mark Nadia Hassan Thursday at 9:00 a.m. no-show simulated");
await clickLabel("Barrier Feeling unwell for Nadia Hassan");
list = await tickets();
check("unwell barrier routes human, no advice", list.some((x) => x.caller === "Nadia Hassan"
  && x.barrier === "Feeling unwell" && x.needsHuman && x.assignee === "Nurse Alex"));
await clickLabel("Decline follow-up for Nadia Hassan");
check("decline follow-up closes queue row", (await apptOf("thu-0900")).followUp === "Closed");

/* Reminder cancel path: queue + cancel Elena Fri 9:30 */
await clickLabel("Queue simulated reminder for Elena Petrova Friday at 9:30 a.m.");
await clickLabel("Cancel appointment from reminder for Elena Petrova");
check("reminder cancel frees slot", (await apptOf("fri-0930")).status === "open");
list = await tickets();
check("reminder cancel ticket cancelled", list.some((x) => x.caller === "Elena Petrova" && x.status === "Cancelled" && x.lifecycleKind === "reminder"));

/* Jordan change-request overlay + board sync */
await page.evaluate(() => window.scrollTo(0, 0));
await click("Try another scenario").catch(() => {});
await click("New-patient booking");
await click("Answer the call");
await click("I'd like to book a first visit");
await click("Jordan Lee");
await click("A check-up — Thursday morning");
await click("Confirm my appointment");
await click("I need to change it");
t = await text();
check("change-request line exact", t.includes("Your appointment stays booked until staff confirm the change."));
list = await tickets();
check("change request needs human on call ticket", list.some((x) => x.caller === "Jordan Lee" && x.needsHuman
  && /Change requested/.test(x.lifecycleState ?? "")));
await click("Back to my call");
await click("Yes, that's perfect");
await click("No callback needed");
await click("Thank you!");
await sleep(600);
const thuAm = await apptOf("thu-am");
check("board Thu 10:30 shared-resource state honest", thuAm.patient === "Jordan Lee" || (thuAm.ticketRefs ?? 0) >= 1,
  `${thuAm.patient} refs=${thuAm.ticketRefs}`);

/* Integrity, search, export, downloads */
list = await tickets();
check("ticket ids unique", new Set(list.map((x) => x.id)).size === list.length, `${list.length} tickets`);
const csv = await page.evaluate(() => window.__pipExportCsv());
const json = JSON.parse(await page.evaluate(() => window.__pipExportJson()));
check("CSV lifecycle columns + values", /Lifecycle,Appointment,Lifecycle state,Barrier,Late minutes/.test(csv) && /backfill/.test(csv));
check("JSON lifecycle fields", json.some((x) => x.lifecycleKind === "backfill") && json.some((x) => x.barrier === "Transport"));
await page.getByLabel(/Search tickets/).fill("backfill");
await sleep(400);
check("search finds lifecycle tickets", /Lifecycle \(backfill\)/.test(await text()));
await page.getByLabel(/Search tickets/).fill("");
for (const [label, ext] of [["CSV", ".csv"], ["JSON", ".json"]]) {
  const dlBtn = page.getByRole("button", { name: new RegExp("Download " + label) }).first();
  const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 8000 }).catch(() => null), dlBtn.click()]);
  check(`${label} real download`, !!dl && dl.suggestedFilename().endsWith(ext), dl?.suggestedFilename() || "none");
}

/* Persistence + two-tab sync */
const before = (await tickets()).length;
await page.reload({ waitUntil: "domcontentloaded" }); await sleep(900);
check("persistence across reload", (await tickets()).length === before
  && (await apptOf("fri-1100")).patient === "Mia Chen");
const page2 = await ctx.newPage();
await page2.route("**/*", (r) => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
await page2.goto(BASE + "/", { waitUntil: "domcontentloaded" }); await sleep(900);
await page2.getByLabel("Waitlist name, synthetic").fill("Two Tab Tester");
await page2.getByRole("button", { name: "Join waitlist (simulated)", exact: true }).click(); await sleep(700);
t = await text();
check("two-tab waitlist sync", /Two Tab Tester/.test(t));
await page2.close();

/* Voice recordings exist x3 */
for (const line of ["confirm-done", "confirm-none", "confirm-change", "late-ask", "late-within", "late-beyond"]) {
  const sizes = await page.evaluate(async (l) => {
    const out = [];
    for (const v of ["warm-us", "warm-uk", "calm"]) {
      const r = await fetch(`/voices/${v}/${l}.mp3`);
      out.push(r.ok ? (await r.blob()).size : 0);
    }
    return out;
  }, line);
  check(`Kokoro ${line} x3 voices`, sizes.every((n) => n > 10000 && n < 92160), sizes.join("/"));
}

for (const w of [834, 390]) {
  await page.setViewportSize({ width: w, height: 900 }); await sleep(500);
  check(`${w}px zero overflow`, (await overflow()) <= 0, `overflow=${await overflow()}`);
}
check("zero app console errors", consoleErrors.length === 0, consoleErrors.join(" | "));
await browser.close();
const passed = results.filter((r) => r.ok).length;
console.log(`\n${passed}/${results.length} passed`);
process.exit(passed === results.length ? 0 : 1);
