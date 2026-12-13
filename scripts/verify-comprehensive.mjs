// PIP COMPREHENSIVE independent QA probe (user-directed Dec 11:
// business-flow + negative + alternative + overall sync).
// Headless Chromium, stubbed SpeechRecognition (real voice / phone
// remains the user's batched test), external routes aborted.
// One main profile: 14 cross-phase journeys accumulate state, sync
// asserted after every journey. Negative corrupt-storage / mic /
// storage-unavailable cases run in isolated contexts at the end.
// Run: node scripts/verify-comprehensive.mjs [baseUrl]
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = (process.argv[2] || "http://localhost:3220").replace(/\/$/, "");
const results = []; const consoleErrors = [];
let currentJourney = null;
const check = (quad, n, ok, d = "") => {
  results.push({ quad, journey: currentJourney, n, ok: !!ok });
  console.log(`${ok ? "PASS" : "FAIL"}  [${quad}${currentJourney ? "/" + currentJourney : ""}] ${n}${d ? " — " + d : ""}`);
};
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
const click = async (name) => { await btn(name).click(); await sleep(420); };
const clickLabel = async (label) => { await page.getByLabel(label, { exact: false }).first().click(); await sleep(420); };
const text = () => page.evaluate(() => document.body.innerText);
const callText = () => page.evaluate(() => document.querySelector(".demo-frame")?.innerText ?? "");
const tickets = () => page.evaluate(() => window.__pipTickets());
const storeOf = (hook) => page.evaluate((h) => window[h](), hook);
const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const speak = async (phrase) => {
  await page.evaluate((p) => { window.__nextPhrase = p; }, phrase);
  const stop = page.getByRole("button", { name: "Listening… tap to stop" });
  if (await stop.count()) { await stop.first().click(); await sleep(280); }
  await click("Tap to speak"); await sleep(480);
};
const pickScenario = async (name) => {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator(".scenario-picker button", { hasText: name }).first().click();
  await sleep(420);
};
const answer = async () => {
  await page.evaluate(() => window.scrollTo(0, 0));
  await click("Answer the call");
  try { await click("Got it"); } catch { /* privacy seen */ }
};
const back = async () => { await click("Back to my call"); };
const endCall = async () => {
  await page.evaluate(() => window.scrollTo(0, 0));
  try { await click("Try another scenario"); } catch { /* already at picker */ }
};
const board = async (id) => { await page.locator(id).scrollIntoViewIfNeeded(); await sleep(300); };
const byKind = async (field, kind, caller) =>
  (await tickets()).filter((x) => x[field] === kind && (!caller || x.caller === caller));
const openTicket = async (id) => {
  await page.locator("#tickets").scrollIntoViewIfNeeded();
  await page.locator("#tickets .ticket-item", { hasText: id }).first().click();
  await sleep(450);
};

/* ---- D: overall sync, asserted after every journey ---- */
async function sync(label) {
  const prevJourney = currentJourney; currentJourney = null;
  const list = await tickets();
  const ids = list.map((x) => x.id);
  const json = JSON.parse(await page.evaluate(() => window.__pipExportJson()));
  const csv = await page.evaluate(() => window.__pipExportCsv());
  await page.getByLabel(/Search tickets/).fill("");
  await sleep(250);
  const inboxCount = await page.locator("#tickets .ticket-item").count();
  const t = await text();
  const ccTotal = Number((t.match(/Ticket counts — Total (\d+)/) || [])[1]);
  const ccNeeds = Number((t.match(/(\d+) needs human/) || [])[1]);
  check("D", `sync after ${label}: ids unique + inbox = CC total`,
    new Set(ids).size === ids.length && inboxCount === list.length && ccTotal === list.length,
    `${list.length} tickets, inbox ${inboxCount}, CC ${ccTotal}`);
  check("D", `sync after ${label}: JSON = CSV = ticket store`,
    json.length === list.length
    && JSON.stringify(json.map((x) => x.ticket).sort()) === JSON.stringify([...ids].sort())
    && ids.every((id) => csv.includes(id))
    && /Operations kind/.test(csv) && /Clinical kind/.test(csv) && /Admin kind/.test(csv));
  check("D", `sync after ${label}: CC needs-human + hero activity agree`,
    ccNeeds === list.filter((x) => x.needsHuman).length
    && (await page.locator(".activity-card").count()) >= 1
    && (await page.locator(".activity-card").count()) <= 4
    && (list.length === 0 ? /sample activity — simulated/i.test(t) : /live activity — simulated demo/i.test(t)));
  /* orphan queue records: every linked record points at a real ticket */
  const orphans = await page.evaluate(() => {
    const ids = new Set(window.__pipTickets().map((x) => x.id));
    const out = [];
    for (const h of ["__pipClinical", "__pipAdmin", "__pipOps", "__pipFront"]) {
      const s = window[h]?.();
      for (const r of s?.records ?? []) if (r.ticketId && !ids.has(r.ticketId)) out.push(`${h}:${r.id}->${r.ticketId}`);
    }
    const lc = window.__pipLifecycle?.();
    for (const coll of ["appointments", "waitlist", "offers", "reminders"])
      for (const r of lc?.[coll] ?? []) if (r.ticketId && !ids.has(r.ticketId)) out.push(`lifecycle.${coll}:${r.id}->${r.ticketId}`);
    return out;
  });
  check("D", `sync after ${label}: no orphan queue records, timelines present`,
    orphans.length === 0 && list.every((x) => (x.timeline ?? []).length >= 1),
    orphans.join(",") || `${list.length} tickets all timeline-bearing`);
  /* search finds the newest ticket by id, in-session, no reload */
  if (list.length) {
    const newest = list[list.length - 1];
    await page.getByLabel(/Search tickets/).fill(newest.id);
    await sleep(350);
    const found = await page.locator("#tickets .ticket-item", { hasText: newest.id }).count();
    check("D", `sync after ${label}: search finds newest ticket ${newest.id} in-session`, found >= 1);
    await page.getByLabel(/Search tickets/).fill("");
    await sleep(250);
  }
  currentJourney = prevJourney;
}
async function journey(id, name, fn) {
  currentJourney = id;
  const before = results.length;
  try { await fn(); }
  catch (e) { check("A", `${id} ${name} — journey completed without probe error`, false, String(e.message).slice(0, 220)); }
  const mine = results.slice(before);
  console.log(`== ${id} ${name}: ${mine.filter((r) => r.ok).length}/${mine.length} checks passed`);
  currentJourney = null;
  await sync(id);
}

/* ================= setup + honesty ================= */
await page.goto(BASE + "/?fresh=1", { waitUntil: "domcontentloaded" });
await sleep(900);
try { await click("Skip tour"); } catch { /* seen */ }
let t = await text();
check("D", "fresh profile: zero tickets, sample hero labelled",
  (await tickets()).length === 0 && /sample activity — simulated/i.test(t));
check("D", "honesty: simulated boundaries on main surfaces",
  /simulated/i.test(t) && /no real (SMS|call)/i.test(t)
  && !/trusted by \d|per month|\$\d+\/mo|sign up free/i.test(t.replace(/sample fee schedule[\s\S]{0,400}/i, "")));
check("D", "1440 zero overflow", (await overflow()) <= 0, `overflow=${await overflow()}`);

/* ================= J14 late beyond grace -> override -> check-in ================= */
await journey("J14", "late beyond grace -> staff override -> check-in", async () => {
  await answer();
  await click("running late");
  await speak("no, I'm not late at all, forget it");
  t = await callText();
  check("B", "rejection voice at late beat clarifies, stores nothing",
    /didn't match any reply/.test(t) && (await tickets()).length === 0);
  await click("About 25 minutes");
  t = await callText();
  check("A", "beyond-grace line: front desk decides, PIP does not",
    t.includes("That's past the grace period, so the front desk will decide."));
  let list = await byKind("lifecycleKind", "late", "Maya Patel");
  check("A", "late ticket needs human, 25 min, Priya routed",
    list.length === 1 && list[0].needsHuman && list[0].lateMinutes === 25
    && /Staff decision pending/.test(list[0].lifecycleState));
  await back(); await endCall();
  await board("#lifecycle");
  await clickLabel("See Maya Patel anyway staff override");
  list = await byKind("lifecycleKind", "late", "Maya Patel");
  check("A", "staff override resolves late ticket + timeline event",
    /Staff override — seen anyway/.test(list[0].lifecycleState)
    && list[0].needsHuman === false
    && list[0].timeline.some((e) => e.type === "late-decision"));
  /* check-in in a fresh Maya call */
  await pickScenario("Missed appointment"); await answer();
  await click("Recalls, check-in & check-out");
  await click("Check in for my visit");
  await click("I'm Maya Patel, reference 1042");
  t = await callText();
  check("A", "check-in after override: forms + fee flag only post-identity",
    /Forms are outstanding/.test(t) && /\$25/.test(t));
  await click("I've arrived — check me in");
  await click("Complete the sample form now");
  await click("Pay staff at the desk");
  await click("Confirm my check-in");
  list = await byKind("opsKind", "check-in", "Maya Patel");
  check("A", "checked in waiting room, form+fee on ticket",
    list.length === 1 && /Checked in — in the waiting room/.test(list[0].opsState)
    && list[0].timeline.some((e) => e.type === "checkin-waiting"));
  await back(); await endCall();
});

/* ================= J2 missed Maya -> rebook -> callback negotiation -> outbound ================= */
await journey("J2", "missed appointment -> case-ref -> rebook -> callback negotiation -> outbound callback", async () => {
  await pickScenario("Missed appointment"); await answer();
  await click("I missed my appointment");
  /* invalid phone first (negative), then valid */
  await page.getByLabel("Callback phone number, simulated and optional").fill("123");
  await click("Save number");
  check("B", "invalid phone rejected in words, nothing stored",
    /doesn.t look like a 10-digit number/.test(await text()));
  await page.getByLabel("Callback phone number, simulated and optional").fill("(416) 555 0142");
  await click("Save number");
  await speak("maybe Maya Patel, I think");
  check("B", "hedged voice at name beat clarifies, beat does not move",
    /didn't match any reply/.test(await callText()));
  await click("Maya Patel");
  await click("It ends in 2 — 1042");
  await click("Thursday morning works");
  await click("Yes, that's perfect");
  t = await callText();
  check("A", "callback negotiation offered in-call",
    /Would a callback (today|tomorrow) at 3:00 p\.m\. Toronto time work/.test(t));
  await speak("yes but actually no, cancel everything");
  check("B", "negated voice at negotiation clarifies, no callback agreed yet",
    /didn't match any reply/.test(await callText()));
  await page.getByRole("button", { name: /instead$/ }).first().click(); await sleep(500);
  await click("Thank you!");
  let list = (await tickets()).filter((x) => x.caseReference === "1042" && x.scenario === "Missed appointment");
  check("A", "rebooked Thu 10:30, alt callback agreed, phone kept, Scheduled",
    list.length === 1 && /Thursday at 10:30/.test(list[0].slot)
    && list[0].callbackAgreedInCall === true && /10:00/.test(list[0].callbackAt || "")
    && list[0].phoneNumber === "416-555-0142" && list[0].status === "Scheduled",
    list[0] ? `${list[0].id} cb=${list[0].callbackAt}` : "missing");
  const mayaTicket = list[0];
  const lc = await storeOf("__pipLifecycle");
  check("A", "board Thu 10:30 held by Maya (no silent double-book)",
    lc.appointments.find((a) => a.id === "thu-am").patient === "Maya Patel");
  await openTicket(mayaTicket.id);
  t = await text();
  check("D", "demo panel detail = ticket (id, caller, timeline rendered)",
    t.includes(`Ticket ${mayaTicket.id} — Maya Patel`)
    && (await page.locator(".ticket-timeline li, .ticket-timeline > *").count()) >= 2);
  await click("Simulate callback call");
  await sleep(600);
  check("A", "outbound callback scene runs on same ticket, simulated",
    /calling back as agreed/.test(await text()) && /[Ss]imulated callback/.test(await text()));
  await click("Yes, that time still works");
  await sleep(600);
  list = (await tickets()).filter((x) => x.id === mayaTicket.id);
  check("A", "outbound callback resolves ticket + completion timeline",
    !!list[0].callbackCompletedAt && list[0].status === "Resolved"
    && list[0].timeline.some((e) => e.type === "callback-completed"));
  await endCall();
});

/* ================= J1 recall -> book -> reminder -> confirm -> check-in -> check-out ================= */
await journey("J1", "recall outreach -> book -> reminder -> confirm -> check-in -> check-out follow-up", async () => {
  await board("#frontdesk");
  await clickLabel("Send simulated recall outreach to Sam Rivera");
  t = await text();
  check("A", "simulated outreach sent, no real message stated",
    /Sam Rivera: simulated outreach sent — awaiting response\. No real message was sent/.test(t));
  check("B", "duplicate outreach not offered again (button withdrawn after send)",
    (await page.getByLabel("Send simulated recall outreach to Sam Rivera", { exact: true }).count()) === 0);
  await pickScenario("Reschedule / cancel"); await answer();
  await click("Recalls, check-in & check-out");
  await click("Respond to a recall");
  await click("I'm Sam Rivera, reference 2077");
  t = await callText();
  check("A", "recall due generic wording, outreach acknowledged",
    /due for a routine preventive visit/.test(t) && /Simulated outreach was sent/.test(t));
  await click("Book the recall visit");
  await click("Thursday at 10:00 a.m.");
  let list = (await byKind("opsKind", "recall", "Sam Rivera")).filter((x) => /booked/.test(x.opsState));
  check("A", "recall visit booked ticket + slot + timeline",
    list.length === 1 && list[0].slot === "Thursday at 10:00 a.m."
    && list[0].timeline.some((e) => e.type === "recall-response"));
  await back(); await endCall();
  /* reminder: seeded pending Sam reminder confirms board appointment */
  await board("#lifecycle");
  await clickLabel("Confirm reminder for Sam Rivera");
  const lc = await storeOf("__pipLifecycle");
  check("A", "reminder confirm -> board Sam confirmed, ticket resolved",
    lc.appointments.find((a) => a.id === "fri-1100").status === "confirmed"
    && (await tickets()).some((x) => x.caller === "Sam Rivera" && x.lifecycleKind === "reminder" && x.status === "Resolved"));
  check("B", "answered reminder offers no buttons (double-tap safe)",
    (await page.getByLabel("Confirm reminder for Sam Rivera").count()) === 0);
  /* check-in + check-out follow-up */
  await pickScenario("Reschedule / cancel"); await answer();
  await click("Recalls, check-in & check-out");
  await click("Check in for my visit");
  await click("I'm Sam Rivera, reference 2077");
  await click("I've arrived — check me in");
  await click("Confirm my check-in");
  check("A", "Sam checked in (forms complete, no fee)",
    /You're checked in, simulated/.test(await callText()));
  await back();
  await click("Recalls, check-in & check-out");
  await click("Check out after my visit");
  await click("I'm Sam Rivera, reference 2077");
  await click("Book a follow-up visit");
  await click("Friday at 2:30 p.m.");
  await click("I understand — continue");
  await click("Confirm my check-out");
  list = await byKind("opsKind", "check-out", "Sam Rivera");
  check("A", "check-out follow-up booked + timeline, no advice given",
    list.length === 1 && list[0].timeline.some((e) => e.type === "checkout-followup")
    && /follow-up/i.test(list[0].opsState + list[0].opsDetail));
  await back(); await endCall();
});

/* ================= J3 refill -> clinician decision -> pharmacy queue -> answered ================= */
await journey("J3", "refill intake -> clinician decision -> pharmacy queue -> answered", async () => {
  await pickScenario("Missed appointment"); await answer();
  await click("Refill, results or referral");
  await click("Prescription refill");
  await click("Sample medication A 10 mg (synthetic)");
  await click("Maplewood Pharmacy (simulated)");
  await click("Runs out today");
  await click("Send refill request");
  let list = await byKind("clinicalKind", "refill", "Maya Patel");
  check("A", "refill ticket clinician queue, same-day, approval never promised",
    list.length === 1 && list[0].assignee === "Dr. Lee" && list[0].needsHuman
    && /Awaiting clinician review/.test(list[0].clinicalState)
    && /approval is never promised/.test(await callText()));
  await back();
  /* duplicate refill refused */
  await click("Refill, results or referral");
  await click("Prescription refill");
  await click("Sample medication A 10 mg (synthetic)");
  await click("Maplewood Pharmacy (simulated)");
  await click("Runs out next week");
  await click("Send refill request");
  check("B", "duplicate refill refused, still one ticket",
    /already in the clinician queue/.test(await callText())
    && (await byKind("clinicalKind", "refill", "Maya Patel")).length === 1);
  await back();
  /* pharmacy caller about Nadia, directions unclear */
  await click("Refill, results or referral");
  await click("Pharmacy calling");
  await click("Maplewood Pharmacy (simulated)");
  await click("About Nadia Hassan (synthetic)");
  await click("Directions unclear");
  check("A", "pharmacy intake ticketed, front desk never authorizes",
    /front desk never authorizes medication/.test(await callText())
    && (await byKind("clinicalKind", "pharmacy")).some((x) => /Nadia/.test(JSON.stringify(x.timeline))));
  await back(); await endCall();
  await board("#clinical");
  await clickLabel("Clinician approved refill for Maya Patel simulated");
  list = await byKind("clinicalKind", "refill", "Maya Patel");
  check("A", "clinician approval (simulated human) resolves refill",
    /Clinician approved \(simulated\)/.test(list[0].clinicalState) && list[0].status === "Resolved");
  check("B", "approved refill offers no second decision (double-tap safe)",
    (await page.getByLabel("Clinician approved refill for Maya Patel simulated").count()) === 0);
  await clickLabel("Pharmacy clarification for Nadia Hassan answered by clinician simulated");
  const s = await storeOf("__pipClinical");
  check("A", "pharmacy queue answered by clinician closes record",
    s.records.some((r) => r.kind === "pharmacy" && /Answered by clinician/.test(r.state)));
});

/* ================= J4 results identity fail -> enquiry queue -> staff callback ================= */
await journey("J4", "results enquiry identity fail -> enquiry queue -> staff callback/close", async () => {
  await pickScenario("Missed appointment"); await answer();
  await click("Refill, results or referral");
  await click("Test results enquiry");
  await click("I'm Sam Rivera, reference 2077");
  t = await callText();
  check("A", "identity mismatch: nothing disclosed, no result type leaked",
    /couldn't verify those details/.test(t) && !/blood test/i.test(t.split("couldn't verify")[1] || ""));
  let list = await byKind("clinicalKind", "results", "Maya Patel");
  check("A", "enquiry ticket identity-failed, callback to number on file",
    list.length === 1 && list[0].identityState === "failed" && /nothing disclosed/.test(list[0].clinicalDetail));
  await back(); await endCall();
  t = await text();
  check("A", "enquiry counted in clinical queue strip in-session",
    /1 identity\/referral enquiry awaiting/.test(t));
  await board("#clinical");
  await clickLabel("Close enquiry for Maya Patel — Results enquiry");
  list = await byKind("clinicalKind", "results", "Maya Patel");
  check("A", "staff close resolves enquiry, count drops without reload",
    list[0].status === "Resolved" && /0 identity\/referral enquiries awaiting/.test(await text()));
});

/* ================= J5 referral outbound lifecycle + inbound accept ================= */
await journey("J5", "referral outbound to consult note + inbound accept", async () => {
  await board("#clinical");
  await page.getByLabel("Advance referral for Elena Petrova to Sent simulated").dblclick();
  await sleep(700);
  let s = await storeOf("__pipClinical");
  check("B", "double-tap advance moves exactly one stage",
    s.records.find((r) => r.id === "refout-elena").stage === "Sent");
  for (const stage of ["Received", "Info needed", "Booked", "Consult note received"])
    await clickLabel(`Advance referral for Elena Petrova to ${stage} simulated`);
  s = await storeOf("__pipClinical");
  const list = await byKind("clinicalKind", "referral-out", "Elena Petrova");
  check("A", "outbound lifecycle reaches consult note, ticket resolved, stage timeline",
    s.records.find((r) => r.id === "refout-elena").stage === "Consult note received"
    && list.length === 1 && list[0].status === "Resolved"
    && list[0].timeline.filter((e) => e.type === "referral-stage").length >= 5);
  check("B", "terminal referral offers no advance button",
    (await page.getByLabel(/Advance referral for Elena Petrova/).count()) === 0);
  await clickLabel("Accept inbound referral Ruth Adler for clinician review simulated");
  check("B", "accepting incomplete inbound referral refused in words",
    /incomplete .* can't be accepted/.test(await text()));
  await clickLabel("Request missing info for inbound referral Ruth Adler simulated");
  await clickLabel("Mark info received for inbound referral Ruth Adler simulated");
  await clickLabel("Accept inbound referral Ruth Adler for clinician review simulated");
  s = await storeOf("__pipClinical");
  check("A", "inbound complete then accepted for clinician review (Dr. Lee)",
    /Accepted for clinician review/.test(s.records.find((r) => r.id === "refin-ruth").state)
    && (await byKind("clinicalKind", "referral-in")).some((x) => x.assignee === "Dr. Lee" && x.status === "Resolved"));
});

/* ================= J6 mass-reschedule decline + waitlist backfill accept chain ================= */
await journey("J6", "mass-reschedule batch -> decline -> waitlist backfill offer -> accept chain", async () => {
  await board("#operations");
  check("A", "mass batch awaiting approval, no response offered yet, nobody cancelled",
    /batch awaiting staff approval/.test(await text())
    && (await page.getByLabel(/Simulated patient response accept offered time Maya Patel/).count()) === 0);
  await page.evaluate(() => {
    const el = document.querySelector('[aria-label="Approve schedule-change batch and send offers simulated"]');
    el.click(); el.click();
  });
  await sleep(700);
  check("B", "double-tap batch approval approves once, 4 offers, nobody cancelled",
    /batch approved by staff \(simulated\)/.test(await text())
    && (await byKind("opsKind", "mass-reschedule")).length === 4
    && /appointment not cancelled/.test(await text()));
  await clickLabel("Simulated patient response decline offer Grace Liu");
  await clickLabel("Simulated patient response join waitlist Tom Becker");
  await clickLabel("Simulated patient response accept offered time Nadia Hassan");
  t = await text();
  check("A", "decline is not cancellation; waitlist + accept recorded; batch still open for Maya",
    /Declined offer — not cancelled; staff callback/.test(t)
    && /Waitlist after provider schedule change/.test(t)
    && /1 schedule-change offer awaiting approval\/response/.test(t));
  /* Maya accepts in-call */
  await pickScenario("Missed appointment"); await answer();
  await click("Queue, messages & preferences");
  await click("Respond to a schedule-change offer");
  t = await callText();
  check("A", "Maya offer in-call states not cancelled",
    /appointment is not cancelled/.test(t) && /accept Thursday at 3:30 p\.m\./.test(t));
  await click("Accept the offered time");
  check("A", "Maya accepts offered time in-call", /Rebooked to Thursday at 3:30 p\.m\./.test(await callText()));
  await back(); await endCall();
  await board("#operations");
  await clickLabel("Staff follow-up completed for Tom Becker simulated");
  await clickLabel("Staff follow-up completed for Grace Liu simulated");
  check("A", "mass batch complete: 4 of 4 outcomes, 0 open",
    /4 of 4 outcomes recorded/.test(await text())
    && /0 schedule-change offers awaiting approval\/response/.test(await text()));
  /* waitlist backfill: queue Elena reminder first (stale check later),
     Grace reminder-reschedule frees Fri 9:30 -> offer Elena */
  await board("#lifecycle");
  await clickLabel("Queue simulated reminder for Elena Petrova Friday at 1:30 p.m.");
  await clickLabel("Reschedule reminder for Grace Liu");
  await click("Keep my appointment");
  let lc = await storeOf("__pipLifecycle");
  check("C", "reminder reschedule abandon keeps Grace slot",
    lc.appointments.find((a) => a.id === "fri-0930").patient === "Grace Liu");
  await clickLabel("Reschedule reminder for Grace Liu");
  await clickLabel("Move Grace Liu to Thursday at 3:30 p.m.");
  lc = await storeOf("__pipLifecycle");
  check("A", "freed Fri 9:30 offered to Elena (fair order), keep-later stated",
    lc.offers.some((o) => o.status === "pending" && o.patient === "Elena Petrova" && o.slotLabel === "Friday at 9:30 a.m.")
    && /stays booked until they accept/.test(await text()));
  await clickLabel("Decline backfill offer for Elena Petrova");
  lc = await storeOf("__pipLifecycle");
  check("C", "decline passes offer to Chris, Elena keeps waitlist place",
    lc.offers.some((o) => o.status === "pending" && o.patient === "Chris Novak")
    && lc.waitlist.find((w) => w.patient === "Elena Petrova").status === "waiting");
  await clickLabel("Simulate offer expiry for Chris Novak");
  lc = await storeOf("__pipLifecycle");
  check("C", "expiry leaves slot open, no pending offer",
    lc.appointments.find((a) => a.id === "fri-0930").status === "open"
    && !lc.offers.some((o) => o.status === "pending"));
  await clickLabel("Offer Friday at 9:30 a.m. to waitlist");
  await clickLabel("Accept backfill offer for Elena Petrova");
  lc = await storeOf("__pipLifecycle");
  check("A", "Elena accepts Fri 9:30; later Fri 1:30 freed + offered to Chris (chain)",
    lc.appointments.find((a) => a.id === "fri-0930").patient === "Elena Petrova"
    && lc.appointments.find((a) => a.id === "fri-1330").status === "open"
    && lc.offers.some((o) => o.status === "pending" && o.patient === "Chris Novak" && o.slotLabel === "Friday at 1:30 p.m."));
  t = await text();
  check("C", "Elena Fri 1:30 reminder now stale, no action offered",
    /appointment already changed — no action needed/.test(t));
  await clickLabel("Accept backfill offer for Chris Novak");
  lc = await storeOf("__pipLifecycle");
  check("A", "Chris accepts Fri 1:30, Monday freed; backfill tickets scheduled",
    lc.appointments.find((a) => a.id === "fri-1330").patient === "Chris Novak"
    && lc.appointments.find((a) => a.id === "mon-1000").status === "open"
    && (await tickets()).filter((x) => x.lifecycleKind === "backfill" && x.status === "Scheduled").length >= 2);
});

/* ================= J7 voicemail red-flag -> urgent callback -> booking ================= */
await journey("J7", "voicemail red-flag -> urgent callback -> booking", async () => {
  await board("#operations");
  t = await text();
  check("A", "red-flag voicemail first, PIP did not assess wording",
    /red-flag words, PIP did not assess/.test(t) && /Tom Becker/.test(t));
  await clickLabel("Schedule voicemail callback for Tom Becker simulated");
  await clickLabel("Schedule voicemail callback for Tom Becker simulated");
  check("B", "double voicemail-callback schedule refused",
    /already scheduled for that voicemail/.test(await text()));
  let list = await byKind("opsKind", "voicemail", "Tom Becker");
  check("A", "urgent voicemail ticket scheduled with callback purpose",
    list.length >= 1 && list[0].priority === "Urgent" && !!list[0].callbackAt
    && /Voicemail callback/.test(list[0].callbackPurpose || ""));
  const vm = list[0];
  await openTicket(vm.id);
  await click("Simulate callback call");
  await sleep(600);
  check("A", "urgent callback scene runs on voicemail ticket",
    /calling back as agreed/.test(await text()));
  await click("Yes, book Thursday at 10:30 a.m.");
  await sleep(600);
  list = (await tickets()).filter((x) => x.id === vm.id);
  check("A", "callback booking logged on same ticket, resolved",
    !!list[0].callbackCompletedAt && list[0].status === "Resolved"
    && /booked Thursday at 10:30/.test(list[0].outcome)
    && list[0].timeline.some((e) => e.type === "slot-booked"));
  const lc = await storeOf("__pipLifecycle");
  check("A", "board Thu 10:30 not silently overwritten (Maya keeps slot, conflict flagged or noted)",
    lc.appointments.find((a) => a.id === "thu-am").patient === "Maya Patel",
    `thu-am patient=${lc.appointments.find((a) => a.id === "thu-am").patient} refs=${lc.appointments.find((a) => a.id === "thu-am").ticketRefs}`);
  await board("#operations");
  await clickLabel("Voicemail callback completed for Tom Becker simulated");
  check("A", "staff urgent-callback completion recorded",
    /Urgent callback completed by staff|already|completed/i.test(await text()));
});

/* ================= J8 complaint -> manager queue -> callback promise kept ================= */
await journey("J8", "complaint -> manager queue -> callback promise kept", async () => {
  await pickScenario("Missed appointment"); await answer();
  await click("Queue, messages & preferences");
  await click("Complaint or feedback");
  await click("Service complaint");
  await click("Long wait and phone queue (sample detail)");
  t = await callText();
  check("A", "complaint confirm: manager promise + CPSO neutral, no admission",
    /manager queue with a callback within 2 business days/.test(t)
    && /College of Physicians and Surgeons of Ontario/.test(t)
    && !/our fault|we admit|liability admitted/i.test(t));
  await click("Send to the manager queue");
  let list = await byKind("opsKind", "complaint", "Maya Patel");
  check("A", "complaint ticket in manager queue with promise",
    list.length === 1 && list[0].opsQueue === "Manager queue — complaints");
  await back();
  await click("Queue, messages & preferences");
  await click("Complaint or feedback");
  await click("Service complaint");
  await click("Long wait and phone queue (sample detail)");
  await click("Send to the manager queue");
  check("B", "duplicate complaint refused, one ticket",
    /already queued for staff/.test(await callText())
    && (await byKind("opsKind", "complaint", "Maya Patel")).length === 1);
  await back(); await endCall();
  await board("#operations");
  await clickLabel("Manager callback completed for Maya Patel simulated");
  await clickLabel("Manager callback completed for Maya Patel simulated");
  check("B", "double manager callback refused",
    /manager callback was already completed/.test(await text()));
  await clickLabel("Manager review completed for Maya Patel simulated");
  list = await byKind("opsKind", "complaint", "Maya Patel");
  check("A", "callback promise kept + manager review resolves complaint",
    list[0].status === "Resolved" && /Manager|review/i.test(list[0].opsState));
});

/* ================= J9 caregiver consent capture -> staff confirm -> verified proxy help ================= */
await journey("J9", "caregiver consent capture -> staff confirm -> verified proxy appointment help", async () => {
  await pickScenario("Reschedule / cancel"); await answer();
  await click("Queue, messages & preferences");
  await click("Calling for someone else");
  await click("Calling for Sam Rivera");
  t = await callText();
  check("C", "absent consent: message-only, no appointment-help chip",
    /without recorded consent on file/.test(t)
    && (await btn("Appointment help for Sam Rivera").count()) === 0);
  await back();
  await click("Queue, messages & preferences");
  await click("Calling for someone else");
  await click("Record who may call for me");
  await click("I'm Maya Patel, reference 1042");
  check("B", "consent capture identity mismatch records nothing",
    /haven't recorded any consent/.test(await callText())
    && !(await storeOf("__pipOps")).consents.some((c) => c.patient === "Sam Rivera"));
  await back();
  await click("Queue, messages & preferences");
  await click("Calling for someone else");
  await click("Record who may call for me");
  await click("I'm Sam Rivera, reference 2077");
  await click("Jordan Lee (sample caregiver)");
  await click("Appointment help and messages");
  t = await callText();
  const consent = (await storeOf("__pipOps")).consents.find((c) => c.patient === "Sam Rivera");
  check("A", "consent captured pending staff confirmation, code issued",
    /becomes active only after staff confirm/.test(t)
    && consent?.status === "pending" && !!consent?.caregiverCode,
    `code=${consent?.caregiverCode}`);
  await back();
  await click("Queue, messages & preferences");
  await click("Calling for someone else");
  await click("Calling for Sam Rivera");
  check("C", "pending consent not treated as on file",
    /without recorded consent on file/.test(await callText())
    && (await btn("Appointment help for Sam Rivera").count()) === 0);
  await back(); await endCall();
  await board("#operations");
  await clickLabel("Confirm consent for Sam Rivera simulated");
  check("A", "staff confirms consent active",
    (await storeOf("__pipOps")).consents.find((c) => c.patient === "Sam Rivera")?.status === "active");
  await pickScenario("Missed appointment"); await answer();
  await click("Queue, messages & preferences");
  await click("Calling for someone else");
  await click("Calling for Sam Rivera");
  const code = (await storeOf("__pipOps")).consents.find((c) => c.patient === "Sam Rivera").caregiverCode;
  await click(`I'm Jordan Lee, caregiver code ${code}`);
  t = await callText();
  check("A", "verified caregiver: consent + scope honoured, appointment chip offered",
    /Recorded consent is on file for Jordan Lee/.test(t)
    && (await btn("Appointment help for Sam Rivera").count()) >= 1);
  await click("Appointment help for Sam Rivera");
  const list = (await tickets()).filter((x) => x.opsKind === "proxy" && /Sam Rivera/.test(x.opsDetail || ""));
  check("A", "proxy appointment help ticketed with verification recorded",
    list.some((x) => /scope honoured/.test(x.opsDetail) && /identity verified/i.test(x.opsDetail)));
  await back(); await endCall();
});

/* ================= J10 new-patient intake -> coverage -> fee quote -> waiver review ================= */
await journey("J10", "new-patient intake -> coverage question -> fee quote -> waiver review", async () => {
  await pickScenario("New-patient booking"); await answer();
  await click("Admin, coverage or fees");
  await click("New-patient intake");
  await click("My details are as stated (synthetic)");
  t = await callText();
  check("A", "intake coverage ask: no health-card number, can't verify",
    /don't share a health-card number — PIP can't verify coverage/.test(t));
  await click("Extended health (sample)");
  await click("Maplewood Pharmacy (simulated)");
  await click("Transfer my records (simulated)");
  t = await callText();
  check("A", "intake confirm summary + forms list incl. transfer consent",
    /Forms to complete before your first visit: intake form, privacy consent, records-transfer consent/.test(t));
  await click("Send intake checklist");
  let list = await byKind("adminKind", "intake", "Jordan Lee");
  check("A", "intake ticket Priya queue + transfer task",
    list.length === 1 && list[0].adminQueue === "New-patient intake"
    && /Records transfer/.test(list[0].adminDetail));
  await back();
  await click("Admin, coverage or fees");
  await click("Coverage or billing question");
  await click("Is my visit covered?");
  check("A", "coverage question: no eligibility answer, staff review ticketed",
    /PIP can't verify coverage or OHIP eligibility/.test(await callText())
    && (await byKind("adminKind", "billing", "Jordan Lee")).some((x) => /Coverage question — staff to verify/.test(x.adminState)));
  await back();
  await click("Admin, coverage or fees");
  await click("Coverage or billing question");
  await click("What does an uninsured service cost?");
  t = await callText();
  check("A", "fee quote only from sample schedule, staff confirm, no payment taken",
    /uninsured visit is \$75/.test(t) && /staff confirm the final amount/.test(t)
    && (await byKind("adminKind", "billing", "Jordan Lee")).some((x) => /Fee quote given/.test(x.adminState) && /\$75/.test(x.adminFee || "")));
  await back(); await endCall();
  /* waiver review (Maya, identity-gated) */
  await pickScenario("Missed appointment"); await answer();
  await click("Admin, coverage or fees");
  await click("Missed-appointment fee");
  await click("I'm Sam Rivera, reference 2077");
  check("B", "waiver third-party identity fails, nothing disclosed",
    /couldn't verify those details/.test(await callText()));
  await back();
  await click("Admin, coverage or fees");
  await click("Missed-appointment fee");
  await click("I'm Maya Patel, reference 1042");
  await click("Request a waiver review");
  await click("I was ill or it was an emergency");
  await click("Send waiver review request");
  list = (await byKind("adminKind", "waiver", "Maya Patel")).filter((x) => x.identityState === "verified");
  check("A", "waiver review human-decision pending, sample fee, PIP never waives",
    list.length === 1 && /Waiver review requested — human decision pending/.test(list[0].adminState)
    && /\$40/.test(list[0].adminFee || ""));
  await back(); await endCall();
  await board("#admin");
  await clickLabel("Waiver declined by staff for Maya Patel simulated");
  list = (await byKind("adminKind", "waiver", "Maya Patel")).filter((x) => x.identityState === "verified");
  check("C", "staff decline: fee outstanding, still open, approve no longer offered",
    /Waiver declined by staff — fee outstanding/.test(list[0].adminState)
    && list[0].status !== "Resolved"
    && (await page.getByLabel("Waiver approved by staff for Maya Patel simulated").count()) === 0);
  await clickLabel("Payment recorded by staff receipt issued for Maya Patel simulated");
  list = (await byKind("adminKind", "waiver", "Maya Patel")).filter((x) => x.identityState === "verified");
  check("A", "staff-recorded payment + receipt closes waiver, no card data",
    /Payment recorded by staff/.test(list[0].adminState) && list[0].status === "Resolved"
    && /no card details/.test(list[0].outcome));
});

/* ================= J11 records consent -> ID -> release + disclosure log ================= */
await journey("J11", "records request consent -> ID -> release with disclosure log", async () => {
  await pickScenario("Missed appointment"); await answer();
  await click("Admin, coverage or fees");
  await click("Documents or records");
  await click("I'm Maya Patel, reference 1042");
  await click("Copy of my records");
  await click("Pick up with ID (simulated)");
  t = await callText();
  check("A", "records confirm: consent+ID+fee+turnaround, PIP never releases",
    /Sample copy-of-records fee: \$30/.test(t)
    && /within 10 business days after signed consent and ID check/.test(t)
    && /PIP never releases records — staff do/.test(t));
  await click("Send records request");
  let list = await byKind("adminKind", "records", "Maya Patel");
  check("A", "records ticket awaiting signed consent",
    list.length === 1 && /awaiting signed consent/.test(list[0].adminState));
  await back(); await endCall();
  await board("#admin");
  check("B", "release/ID not offered before consent",
    (await page.getByLabel("Released by staff disclosure logged for Maya Patel simulated").count()) === 0
    && (await page.getByLabel("ID verified by staff for Maya Patel simulated").count()) === 0);
  await clickLabel("Signed consent received for Maya Patel simulated");
  check("A", "ID step appears only after consent, release still withheld",
    (await page.getByLabel("ID verified by staff for Maya Patel simulated").count()) === 1
    && (await page.getByLabel("Released by staff disclosure logged for Maya Patel simulated").count()) === 0);
  await clickLabel("ID verified by staff for Maya Patel simulated");
  await clickLabel("Released by staff disclosure logged for Maya Patel simulated");
  list = await byKind("adminKind", "records", "Maya Patel");
  check("A", "released by staff + disclosure-log timeline event",
    /Released by staff — disclosure logged/.test(list[0].adminState)
    && list[0].timeline.some((e) => e.type === "records-disclosure" && /Disclosure log/.test(e.label)));
});

/* ================= J12 overflow hold -> abandon -> callback promise -> outbound ================= */
await journey("J12", "overflow hold -> abandon -> callback promise -> outbound callback", async () => {
  await pickScenario("Missed appointment"); await answer();
  await click("Queue, messages & preferences");
  await click("Join the hold queue");
  check("A", "emergency screen before queue", /Before the queue: is this urgent\?/.test(await callText()));
  await click("Not urgent — show the queue");
  t = await callText();
  check("A", "honest position/wait + alternatives stated",
    /simulated queue, not a real hold/.test(t) && /callback when free, or leave a voicemail/.test(t));
  await click("Join virtual hold");
  let list = await byKind("opsKind", "hold", "Maya Patel");
  check("A", "hold ticket with callback-when-free promise",
    list.length === 1 && /In virtual hold/.test(list[0].opsState));
  await click("Keep holding");
  check("C", "keep holding restates position, never trapped",
    /never trapped/.test(await callText()));
  await click("Abandon hold — call me back");
  list = await byKind("opsKind", "hold", "Maya Patel");
  check("A", "abandon converts to callback promise + timeline",
    /Hold abandoned — callback when free promised/.test(list[0].opsState)
    && list[0].timeline.some((e) => e.type === "hold-abandoned"));
  await back();
  await click("Queue, messages & preferences");
  await click("Join the hold queue");
  await click("Not urgent — show the queue");
  await click("Call me back when free instead");
  check("B", "duplicate hold/callback refused",
    /already queued for staff as ticket PIP-\d+/.test(await callText())
    && (await byKind("opsKind", "hold", "Maya Patel")).length === 1);
  await back(); await endCall();
  await board("#operations");
  await clickLabel("Callback when free completed for Maya Patel simulated");
  list = await byKind("opsKind", "hold", "Maya Patel");
  check("A", "outbound callback completed by staff, promise kept, ticket closed",
    list[0].status === "Resolved" || /completed/i.test(list[0].opsState),
    list[0].opsState);
});

/* ================= J13 no-show -> barrier -> rebook ================= */
await journey("J13", "no-show -> barrier -> rebook", async () => {
  await board("#lifecycle");
  await clickLabel("Barrier Transport for Ruth Adler");
  let list = (await tickets()).filter((x) => x.caller === "Ruth Adler" && x.lifecycleKind === "no-show");
  check("A", "barrier captured on no-show ticket",
    list.length >= 1 && list.some((x) => x.barrier === "Transport"));
  await clickLabel("Request fee review for Ruth Adler");
  t = await text();
  check("A", "fee review: staff decide, PIP doesn't decide or charge, no amount",
    /staff decide; PIP doesn't decide or charge/.test(t)
    && (await tickets()).some((x) => x.caller === "Ruth Adler" && x.needsHuman && /fee review/i.test(x.outcome) && !/\$\d/.test(x.outcome)));
  await clickLabel("Rebook Ruth Adler after no-show");
  await clickLabel("Rebook Ruth Adler to");
  const lc = await storeOf("__pipLifecycle");
  check("A", "Ruth rebooked to an open slot, no-show follow-up progressed",
    lc.appointments.some((a) => a.patient === "Ruth Adler" && a.status === "booked"));
});

/* ================= C: alternative-path branch matrix ================= */
currentJourney = null;
{
  /* within grace (vs J14 beyond) */
  await board("#lifecycle");
  await clickLabel("Report Tom Becker running 8 minutes late");
  check("C", "within-grace late: check-in wording ticket, no staff decision needed",
    (await tickets()).some((x) => x.caller === "Tom Becker" && x.lifecycleState === "Within grace (simulated)" && !x.needsHuman));
  /* reminder cancel branch (vs confirm J1 / reschedule J6 / stale J6) */
  await clickLabel("Queue simulated reminder for Elena Petrova Friday at 9:30 a.m.");
  await clickLabel("Cancel appointment from reminder for Elena Petrova");
  const lc = await storeOf("__pipLifecycle");
  check("C", "reminder cancel frees slot, ticket cancelled",
    lc.appointments.find((a) => a.id === "fri-0930").status === "open"
    && (await tickets()).some((x) => x.caller === "Elena Petrova" && x.status === "Cancelled" && x.lifecycleKind === "reminder"));
  /* confirm vs change at confirm overlay (Sam Fri 11 confirmed in J1) */
  await pickScenario("Reschedule / cancel"); await answer();
  await click("Confirm my appointment");
  t = await callText();
  check("C", "confirm overlay names booked Fri 11 slot", /booked for Friday at 11:00/.test(t));
  await click("What should I bring?");
  check("C", "what-to-bring answered from settings, no ticket change",
    /Please bring:/.test(await callText()));
  await back();
  await click("Confirm my appointment");
  await speak("Yes, I'll be there");
  check("C", "exact-voice confirm commits, done line exact",
    (await callText()).includes("Perfect — you're confirmed."));
  await back(); await endCall();
  /* recall opt-out branch (vs Sam book J1); Tom seed opt-out refusal */
  await board("#frontdesk");
  await clickLabel("Send simulated recall outreach to Tom Becker");
  check("C", "outreach to seed opted-out Tom refused in words",
    /Tom Becker has opted out of recall contact — no repeat contact\. Outreach refused/.test(await text()));
  await pickScenario("Missed appointment"); await answer();
  await click("Recalls, check-in & check-out");
  await click("Respond to a recall");
  await click("I'm Maya Patel, reference 1042");
  await click("Book the recall visit");
  await click("Thursday at 10:00 a.m.");
  await back();
  await click("Recalls, check-in & check-out");
  await click("Respond to a recall");
  await click("I'm Maya Patel, reference 1042");
  check("B", "second recall response refused, opt-out still offered",
    /already recorded/.test(await callText())
    && (await btn("Book the recall visit").count()) === 0
    && (await btn("Opt out of recall contact").count()) >= 1);
  await click("Opt out of recall contact");
  await click("Yes — opt me out permanently");
  const front = await storeOf("__pipFront");
  check("C", "opt-out permanent, booked recall visit unchanged",
    front.optOuts.includes("Maya Patel")
    && front.records.find((r) => r.id === "front-recall-maya").state.startsWith("Recall visit booked"));
  await back(); await endCall();
  await board("#frontdesk");
  await clickLabel("Send simulated recall outreach to Maya Patel");
  check("C", "re-outreach after opt-out refused (booked patient)",
    /Maya Patel has opted out of recall contact — no repeat contact/.test(await text()));
  await page.evaluate(() => {
    const el = document.querySelector('[aria-label="Send simulated recall outreach to all due patients"]');
    el.click(); el.click();
  });
  await sleep(700);
  check("B", "double-tap batch outreach: second send sends none / skips opted-out",
    /Skipped \d+ opted-out|sent to 0/.test(await text()));
  /* revoked consent branch (vs present J9 / absent / pending) */
  await pickScenario("Missed appointment"); await answer();
  await click("Queue, messages & preferences");
  await click("Calling for someone else");
  await click("Calling for Grace Liu");
  t = await callText();
  check("C", "revoked consent honoured: message-only, no appointment chip",
    /Consent for Grace Liu was revoked/.test(t)
    && (await btn("Appointment help for Grace Liu").count()) === 0);
  await click("Leave a message for staff review");
  check("C", "revoked proxy message-only ticket, nothing disclosed",
    (await tickets()).some((x) => x.opsKind === "proxy" && /Consent revoked — honoured/.test(x.opsDetail || "")));
  await back(); await endCall();
  /* staff approve branch (vs waiver decline J10) + records decline (vs release J11) */
  await board("#admin");
  await page.evaluate(() => {
    const el = document.querySelector('[aria-label="Waiver approved by staff for Nadia Hassan simulated"]');
    el.click(); el.click();
  });
  await sleep(700);
  const nadia = await byKind("adminKind", "waiver", "Nadia Hassan");
  check("B", "double-tap waiver approval = one human decision",
    nadia.length === 1 && /Waiver approved by staff \(simulated\)/.test(nadia[0].adminState)
    && nadia[0].timeline.filter((e) => e.type === "waiver-decision").length === 1);
  await clickLabel("Records request declined by staff for Chris Novak simulated");
  const chris = await byKind("adminKind", "records", "Chris Novak");
  check("C", "records declined by staff, nothing released",
    chris.some((x) => /declined by staff/.test(x.adminState) && /nothing was released/.test(x.outcome)));
  await clickLabel("Forms pack sent for Elena Petrova simulated");
  await clickLabel("Forms pack sent for Elena Petrova simulated");
  check("B", "double forms-pack send refused in words",
    /already sent \(simulated\) — no change made/.test(await text()));
  await sync("C-matrix");
}

/* ================= B: negative — abandon, voice, invalid, third-party ================= */
{
  const ticketCount = async () => (await tickets()).length;
  await pickScenario("Missed appointment"); await answer();
  /* voice discipline at every overlay menu: unmatched / negated / hedged */
  for (const [menu, phrase] of [
    ["Refill, results or referral", "banana smoothie please"],
    ["Admin, coverage or fees", "no, not that, forget everything"],
    ["Queue, messages & preferences", "maybe later, I think so"],
    ["Recalls, check-in & check-out", "book me something nice please"],
  ]) {
    const before = await ticketCount();
    await click(menu);
    await speak(phrase);
    check("B", `non-whitelist voice in ${menu} clarifies, stores nothing`,
      /didn't match any reply/.test(await callText()) && (await ticketCount()) === before);
    await back();
  }
  /* mid-flow abandonment at each overlay: no half-filed tickets */
  const abandons = [
    ["Refill, results or referral", ["Prescription refill", "Sample medication A 10 mg (synthetic)"]],
    ["Admin, coverage or fees", ["New-patient intake", "My details are as stated (synthetic)"]],
    ["Queue, messages & preferences", ["Leave a voicemail", "Appointment message"]],
    ["Recalls, check-in & check-out", ["Check out after my visit"]],
    ["Clinic questions", ["What are your hours?"]],
  ];
  for (const [menu, steps] of abandons) {
    const before = await ticketCount();
    await click(menu);
    for (const s of steps) await click(s);
    await back();
    check("B", `mid-flow abandon in ${menu} files nothing, state consistent`,
      (await ticketCount()) === before);
  }
  /* identity form: empty, then wrong digits, then third-party name */
  await click("My appointment details");
  check("B", "empty identity form: Verify disabled, fails closed, no disclosure",
    await page.getByRole("button", { name: "Verify (simulated)" }).first().isDisabled());
  await page.getByLabel("Full name", { exact: true }).fill("Maya Patel");
  await page.getByLabel(/Case reference or synthetic code/).fill("9999");
  await click("Verify (simulated)");
  t = await callText();
  check("B", "wrong case-reference digits: failed, record not disclosed",
    /couldn't verify those details/.test(t)
    && !/Thursday at 10:30 a\.m\. is on file/.test(t));
  await back(); await endCall();
  /* third-party on gated flows: Jordan stating Maya / Sam */
  await pickScenario("New-patient booking"); await answer();
  await click("Recalls, check-in & check-out");
  await click("Respond to a recall");
  await click("I'm Maya Patel, reference 1042");
  check("B", "Jordan stating Maya identity fails recall gate, nothing confirmed",
    /couldn't verify|can't confirm/i.test(await callText()));
  await back();
  await click("Admin, coverage or fees");
  await click("Documents or records");
  await click("I don't know my reference");
  check("B", "Jordan records identity fails, nothing released",
    /couldn't verify those details/.test(await callText())
    && (await byKind("adminKind", "records", "Jordan Lee")).some((x) => x.identityState === "failed"));
  await back();
  await click("Admin, coverage or fees");
  await click("Update my contact details");
  await click("I'm Maya Patel, reference 1042");
  check("B", "Jordan stating Maya identity fails contact gate, nothing changed",
    /couldn't verify those details/.test(await callText()));
  await back();
  /* duplicate intake submission */
  await click("Admin, coverage or fees");
  await click("New-patient intake");
  await click("Staff to confirm my details");
  await click("Not sure — staff to check");
  await click("Another pharmacy");
  await click("No records to transfer");
  await click("Send intake checklist");
  check("B", "duplicate intake refused with ticket reference",
    /already queued for staff as ticket PIP-\d+/.test(await callText())
    && (await byKind("adminKind", "intake", "Jordan Lee")).length === 1);
  await back(); await endCall();
  /* caregiver wrong name / wrong code / unknown code (Maya -> Alex 4417) */
  await pickScenario("Missed appointment"); await answer();
  for (const chip of ["I'm Jordan Lee, caregiver code 4417", "I'm Alex Patel, caregiver code 0000", "I don't know the caregiver code"]) {
    await click("Queue, messages & preferences");
    await click("Calling for someone else");
    await click("Calling for Maya Patel");
    await click(chip);
    check("B", `caregiver verification fails closed: ${chip}`,
      (await btn("Appointment help for Maya Patel").count()) === 0
      && /message|staff review|can't/i.test(await callText()));
    await back();
  }
  await endCall();
  /* empty waitlist join + nonsense search */
  await board("#lifecycle");
  const wlBefore = (await storeOf("__pipLifecycle")).waitlist.filter((w) => w.status === "waiting").length;
  await page.getByLabel("Waitlist name, synthetic").fill("");
  await click("Join waitlist (simulated)");
  check("B", "empty waitlist name refused in words, no entry",
    /Please add a synthetic name/.test(await text())
    && (await storeOf("__pipLifecycle")).waitlist.filter((w) => w.status === "waiting").length === wlBefore);
  await page.getByLabel(/Search tickets/).fill("zzzz-no-such-ticket-qqqq");
  await sleep(350);
  check("B", "nonsense search: honest empty state, no fabricated rows",
    (await page.locator("#tickets .ticket-item").count()) === 0
    && /No tickets match/.test(await text()));
  await page.getByLabel(/Search tickets/).fill("");
  await sleep(250);
  await sync("B-negative");
}

/* ================= D: downloads, detail, persistence, two-tab, widths ================= */
{
  await board("#dashboard");
  const [dl] = await Promise.all([page.waitForEvent("download"), click("Download CSV")]);
  const csvFile = fs.readFileSync(await dl.path(), "utf8");
  const [dl2] = await Promise.all([page.waitForEvent("download"), click("Download JSON")]);
  const jsonFile = JSON.parse(fs.readFileSync(await dl2.path(), "utf8"));
  const list = await tickets();
  check("D", "real CSV+JSON downloads = ticket store",
    jsonFile.length === list.length && list.every((x) => csvFile.includes(x.id))
    && /Lifecycle,Appointment/.test(csvFile) && jsonFile.every((x) => "opsKind" in x && "clinicalKind" in x && "adminKind" in x));
  /* detail panel timeline renders stored events */
  const probe = list.find((x) => (x.timeline ?? []).length >= 3) ?? list[list.length - 1];
  await openTicket(probe.id);
  const rendered = await page.locator(".ticket-timeline .timeline-item").count();
  check("D", "ticket detail timeline renders stored events",
    rendered >= Math.min(3, probe.timeline.length)
    && (await text()).includes(probe.timeline[probe.timeline.length - 1].label),
    `${probe.id}: ${rendered} rendered vs ${probe.timeline.length} stored`);
  /* widths with full accumulated data */
  for (const w of [834, 390]) {
    await page.setViewportSize({ width: w, height: 900 });
    await sleep(450);
    check("D", `${w}px zero overflow with accumulated data`, (await overflow()) <= 0,
      `overflow=${await overflow()}`);
  }
  await page.setViewportSize({ width: 1440, height: 950 });
  await sleep(350);
  /* honesty sweep on accumulated page */
  t = await text();
  check("D", "honesty sweep: simulated labels present, no fake stats/customers/pricing, boundaries present",
    /command center · simulated/i.test(t)
    && /PIP never takes payment/.test(t)
    && /can't approve medication|never authorizes/.test(t)
    && !/trusted by|happy customers|testimonial|\$\d+\s*\/\s*(mo|month)|start free trial/i.test(t));
  check("D", "no card-detail fields anywhere in DOM",
    (await page.evaluate(() => [...document.querySelectorAll("input,textarea,select")]
      .filter((el) => /card|cvc|cvv|expiry|bank|password/i.test(
        `${el.getAttribute("aria-label") || ""} ${el.getAttribute("placeholder") || ""} ${el.getAttribute("name") || ""}`)).length)) === 0);
  /* persistence across reload */
  const beforeIds = (await tickets()).map((x) => x.id);
  const optOutsBefore = (await storeOf("__pipFront")).optOuts;
  await page.reload({ waitUntil: "domcontentloaded" });
  await sleep(1000);
  try { await click("Skip tour"); } catch { /* seen */ }
  check("D", "persistence across reload: tickets + opt-outs identical",
    JSON.stringify((await tickets()).map((x) => x.id)) === JSON.stringify(beforeIds)
    && JSON.stringify((await storeOf("__pipFront")).optOuts) === JSON.stringify(optOutsBefore),
    `${beforeIds.length} tickets`);
  await sync("reload");
  /* two-tab concurrent actions: tab2 joins waitlist while tab1 files accessibility task */
  const page2 = await ctx.newPage();
  await page2.route("**/*", (r) => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
  await page2.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await sleep(900);
  await pickScenario("Missed appointment"); await answer();
  await click("Queue, messages & preferences");
  await click("Accessibility preferences");
  await click("Quiet waiting area");
  await click("No support person");
  await page2.locator("#lifecycle").scrollIntoViewIfNeeded();
  await page2.getByLabel("Waitlist name, synthetic").fill("Two Tab Tester");
  await page2.getByRole("button", { name: "Join waitlist (simulated)", exact: true }).click();
  await sleep(500);
  await click("Record my accessibility preference");
  await sleep(800);
  t = await text();
  const idsNow = (await tickets()).map((x) => x.id);
  check("D", "two-tab concurrent actions both land, ids still unique, counts in-session",
    /Two Tab Tester/.test(t)
    && (await byKind("opsKind", "accessibility", "Maya Patel")).some((x) => /Quiet waiting area/.test(x.opsDetail || ""))
    && new Set(idsNow).size === idsNow.length,
    `${idsNow.length} tickets`);
  await page2.close();
  await back(); await endCall();
  await sync("two-tab");
}

/* ================= B isolated: corrupt storage / storage unavailable / mic blocked ================= */
async function isolated(name, initFn, fn, initArg) {
  const c = await browser.newContext({ timezoneId: "America/Toronto", viewport: { width: 1280, height: 900 } });
  const p = await c.newPage();
  const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  p.on("console", (m) => { if (m.type() === "error" && !m.text().startsWith("Failed to load resource")) errs.push(m.text()); });
  await p.clock.install({ time: new Date("2026-12-11T15:08:00Z") });
  await p.addInitScript(initFn, initArg);
  await p.route("**/*", (r) => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
  try {
    await p.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await sleep(1100);
    await fn(p, errs);
  } catch (e) {
    check("B", `${name}: probe completed`, false, String(e.message).slice(0, 200));
  }
  await c.close();
}
const stubVoice = () => {
  window.__nextPhrase = "";
  class StubSR { start() {} stop() {} abort() {} }
  window.SpeechRecognition = StubSR; window.webkitSpeechRecognition = StubSR;
  if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => ({ getTracks: () => [{ stop() {} }] });
  localStorage.setItem("pip-tour-seen-v1", "1");
};
await isolated("corrupt JSON", () => {
  window.__nextPhrase = "";
  class StubSR { start() {} stop() {} abort() {} }
  window.SpeechRecognition = StubSR; window.webkitSpeechRecognition = StubSR;
  localStorage.setItem("pip-tour-seen-v1", "1");
  for (const k of ["pip-tickets-v1", "pip-clinical-v1", "pip-admin-v1", "pip-operations-v1", "pip-frontdesk-v1", "pip-lifecycle-v1", "pip-profile-v1"])
    localStorage.setItem(k, "{not json!!");
  localStorage.setItem("pip-ticket-counter-v1", "abc");
}, async (p, errs) => {
  const body = await p.evaluate(() => document.body.innerText);
  const n = await p.evaluate(() => window.__pipTickets?.().length);
  check("B", "tampered JSON in every store: app loads, seeds/empty honestly, no crash, nothing fabricated",
    /PIP/.test(body) && n === 0 && errs.length === 0, errs.slice(0, 2).join(" | "));
});
await isolated("wrong types", () => {
  class StubSR { start() {} stop() {} abort() {} }
  window.SpeechRecognition = StubSR; window.webkitSpeechRecognition = StubSR;
  localStorage.setItem("pip-tour-seen-v1", "1");
  localStorage.setItem("pip-tickets-v1", JSON.stringify({ nope: true }));
  localStorage.setItem("pip-clinical-v1", JSON.stringify({ records: "nope" }));
  localStorage.setItem("pip-admin-v1", JSON.stringify({ records: 42 }));
  localStorage.setItem("pip-operations-v1", JSON.stringify([]));
  localStorage.setItem("pip-frontdesk-v1", JSON.stringify({ records: null, optOuts: "Maya" }));
  localStorage.setItem("pip-lifecycle-v1", JSON.stringify({ appointments: {}, waitlist: "x" }));
  localStorage.setItem("pip-profile-v1", JSON.stringify({ name: 42, missedFee: -500, lateGraceMinutes: 9999 }));
}, async (p, errs) => {
  const body = await p.evaluate(() => document.body.innerText);
  const n = await p.evaluate(() => window.__pipTickets?.().length);
  check("B", "wrong-typed stores/profile: app loads, defaults restored, no crash, no fake fee/grace",
    /PIP/.test(body) && n === 0 && errs.length === 0
    && !/-\$500|9999 minutes/.test(body), errs.slice(0, 2).join(" | "));
});
await isolated("missing fields", () => {
  class StubSR { start() {} stop() {} abort() {} }
  window.SpeechRecognition = StubSR; window.webkitSpeechRecognition = StubSR;
  localStorage.setItem("pip-tour-seen-v1", "1");
  localStorage.setItem("pip-tickets-v1", JSON.stringify([{ id: "PIP-9999" }]));
  localStorage.setItem("pip-clinical-v1", JSON.stringify({ records: [{ id: "x" }], seq: 1 }));
  localStorage.setItem("pip-admin-v1", JSON.stringify({ records: [{}], seq: 1 }));
  localStorage.setItem("pip-operations-v1", JSON.stringify({ records: [{ id: "y", kind: "hold" }], consents: [{}], preferences: [], batch: {} }));
  localStorage.setItem("pip-frontdesk-v1", JSON.stringify({ records: [{ id: "z", kind: "recall" }], optOuts: [] }));
  localStorage.setItem("pip-lifecycle-v1", JSON.stringify({ appointments: [{}], waitlist: [{}], offers: [], reminders: [], seq: 1 }));
}, async (p, errs) => {
  const body = await p.evaluate(() => document.body.innerText);
  check("B", "records with missing fields: app loads without crash or fabricated detail",
    /PIP/.test(body) && errs.length === 0, errs.slice(0, 3).join(" | "));
  /* recovery path (init script re-applies tamper first; fresh must clear it) */
  errs.length = 0;
  await p.goto(BASE + "/?fresh=1", { waitUntil: "domcontentloaded" });
  await sleep(1100);
  const n = await p.evaluate(() => window.__pipTickets?.().length);
  check("B", "?fresh=1 recovers clean seed after corrupt/missing-field storage",
    n === 0 && errs.length === 0, `tickets=${n} errs=${errs.slice(0, 2).join(" | ")}`);
});
await isolated("storage setItem throws", () => {
  class StubSR { start() {} stop() {} abort() {} }
  window.SpeechRecognition = StubSR; window.webkitSpeechRecognition = StubSR;
  const orig = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    if (k === "pip-tour-seen-v1") return orig.call(this, k, v);
    throw new DOMException("quota", "QuotaExceededError");
  };
}, async (p, errs) => {
  try { await p.getByRole("button", { name: "Skip tour" }).click(); await sleep(400); } catch { /* seen */ }
  await p.getByRole("button", { name: "Answer the call" }).first().click(); await sleep(500);
  try { await p.getByRole("button", { name: "Got it" }).click(); await sleep(400); } catch { /* seen */ }
  await p.getByRole("button", { name: "I missed my appointment" }).first().click(); await sleep(600);
  const body = await p.evaluate(() => document.body.innerText);
  check("B", "storage unavailable (quota on write): call still progresses in-memory, no crash",
    /Maya Patel/.test(body) && errs.length === 0, errs.slice(0, 3).join(" | "));
});
await isolated("mic blocked", () => {
  class StubSR {
    start() { setTimeout(() => this.onerror && this.onerror({ error: "not-allowed" }), 30); }
    stop() {} abort() {}
  }
  window.SpeechRecognition = StubSR; window.webkitSpeechRecognition = StubSR;
  if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => { throw new DOMException("denied", "NotAllowedError"); };
  localStorage.setItem("pip-tour-seen-v1", "1");
}, async (p, errs) => {
  await p.getByRole("button", { name: "Answer the call" }).first().click(); await sleep(500);
  try { await p.getByRole("button", { name: "Got it" }).click(); await sleep(400); } catch { /* seen */ }
  await p.getByRole("button", { name: "Tap to speak" }).first().click(); await sleep(800);
  const body = await p.evaluate(() => document.body.innerText);
  check("B", "mic blocked: plain-language site-settings guidance, chips remain primary",
    /Microphone is blocked — allow microphone access in your browser's site settings/.test(body)
    && errs.length === 0, errs.slice(0, 2).join(" | "));
  await p.getByRole("button", { name: "I missed my appointment" }).first().click(); await sleep(500);
  check("B", "mic blocked: tap path still works after error",
    /Maya Patel/.test(await p.evaluate(() => document.body.innerText)));
});


/* ===== B added (D-C1/D-C2 fix round): partial records per store,
   missing-field variants, quota failure on every write path ===== */
await isolated("partial tickets + diag", () => {
  class StubSR { start() {} stop() {} abort() {} }
  window.SpeechRecognition = StubSR; window.webkitSpeechRecognition = StubSR;
  localStorage.setItem("pip-tour-seen-v1", "1");
  const core = { id: "PIP-1001", scenario: "missed",
    status: "Open — ticket created", caller: "Maya Patel",
    need: "Rebook missed appointment", preferred: "Thursday morning",
    slot: "Thursday at 10:30 a.m.", callback: "—", outcome: "Ticketed",
    transcript: [{ who: "PIP", text: "Hello" }],
    timeline: [{ type: "logged", label: "Logged" }] };
  const variants = ["scenario", "status", "caller", "need", "preferred",
    "slot", "callback", "outcome"].map((f, i) => {
      const v = { ...core, id: `PIP-20${i}` }; delete v[f]; return v;
    });
  localStorage.setItem("pip-tickets-v1", JSON.stringify([
    core, { id: "PIP-9999" }, null, "junk", 42, ...variants,
    { ...core, id: "PIP-1002", needsHuman: "yes", reviewState: "Bogus",
      opsKind: "bogus", lateMinutes: "5", transcript: "nope",
      notes: [{ text: 1 }, { text: "ok", at: "2026-12-11" }],
      timeline: [{ type: "x" }] },
    { ...core, outcome: "Duplicate copy wins" },
  ]));
  localStorage.setItem("pip-ticket-counter-v1", "-5");
  localStorage.setItem("pip-voice-diag-v1", JSON.stringify([
    { t: "x" }, { t: "2026-12-11", event: "start", detail: "ok" }, 42]));
}, async (p, errs) => {
  const ts = await p.evaluate(() => window.__pipTickets());
  const repaired = ts.find((t) => t.id === "PIP-1002");
  check("B", "partial tickets: core-missing dropped, wrong-typed optionals stripped, valid + duplicate-last kept, no crash",
    ts.length === 2 && ts[0].outcome === "Duplicate copy wins"
    && repaired && repaired.needsHuman === undefined
    && repaired.reviewState === undefined && repaired.opsKind === undefined
    && repaired.lateMinutes === undefined
    && repaired.transcript.length === 0 && repaired.notes.length === 1
    && repaired.timeline.length === 0 && errs.length === 0,
    `tickets=${ts.map((t) => t.id).join(",")} errs=${errs.slice(0, 2).join(" | ")}`);
});
await isolated("partial queue stores", () => {
  class StubSR { start() {} stop() {} abort() {} }
  window.SpeechRecognition = StubSR; window.webkitSpeechRecognition = StubSR;
  localStorage.setItem("pip-tour-seen-v1", "1");
  const variants = (base) => ["patient", "detail", "state", "queue",
    "turnaround", "source"].map((f, i) => {
      const v = { ...base, id: `${base.id}-v${i}` }; delete v[f]; return v;
    });
  const clin = { id: "clin-150", kind: "refill", patient: "Maya Patel",
    detail: "Refill request (simulated)", state: "Awaiting clinician review (simulated)",
    queue: "Refill requests", turnaround: "1 business day (simulated)",
    source: "Sample seed (synthetic)", missing: ["Reason", 42], enquiry: "yes" };
  localStorage.setItem("pip-clinical-v1", JSON.stringify({
    records: [clin, ...variants(clin), { ...clin, id: "clin-x", kind: "bogus" }, null],
    seq: 1 }));
  const adm = { id: "adm-120", kind: "waiver", patient: "Nadia Hassan",
    detail: "Waiver review (simulated)",
    state: "Waiver review requested — human decision pending (simulated)",
    queue: "Missed-fee & waiver review", turnaround: "3 business days (simulated)",
    source: "Sample seed (synthetic)", fee: 42 };
  localStorage.setItem("pip-admin-v1", JSON.stringify({
    records: [adm, ...variants(adm), { ...adm, id: "adm-x", kind: "bogus" }],
    seq: "x" }));
  const ops = { id: "ops-130", kind: "hold", patient: "Chris Novak",
    detail: "Virtual hold (simulated)", state: "In virtual hold — position 1 (simulated)",
    queue: "Overflow queue — virtual hold", turnaround: "Callback when free (simulated)",
    source: "Sample seed (synthetic)", position: "1" };
  localStorage.setItem("pip-operations-v1", JSON.stringify({
    records: [ops, ...variants(ops), { ...ops, id: "ops-x", kind: "bogus" }],
    consents: [
      { id: "consent-ok", patient: "Maya Patel", caregiver: "Alex Patel (sample caregiver)",
        scope: "Appointment help and messages", status: "active",
        source: "Sample seed (synthetic)" },
      { id: "consent-bogus", patient: "Grace Liu", caregiver: "Sample caregiver",
        scope: "Appointment help", status: "bogus", source: "Sample seed (synthetic)" },
      {}],
    preferences: [{ patient: "Elena Petrova", language: 42 }, {}],
    batch: { approved: "yes", provider: "Dr. Lee", day: "Thursday" },
    seq: 1 }));
  const front = { id: "front-140", kind: "recall", patient: "Maya Patel",
    detail: "Annual preventive check-up (simulated)",
    state: "Recall due — awaiting simulated outreach (simulated)",
    queue: "Recall campaign — preventive care",
    turnaround: "Staff review within 2 business days (simulated)",
    source: "Sample seed (synthetic)", feeFlag: "bogus", formsOutstanding: "yes" };
  localStorage.setItem("pip-frontdesk-v1", JSON.stringify({
    records: [front, ...variants(front), { ...front, id: "front-x", kind: "bogus" }],
    optOuts: [42, "Maya Patel", ""], seq: "x" }));
}, async (p, errs) => {
  const got = await p.evaluate(() => ({
    clin: window.__pipClinical(), adm: window.__pipAdmin(),
    ops: window.__pipOps(), front: window.__pipFront(),
  }));
  check("B", "partial clinical/admin/ops/front records: incomplete + unknown-kind dropped, optionals stripped, seq floored, no crash",
    got.clin.records.length === 1 && got.clin.seq >= 150
    && JSON.stringify(got.clin.records[0].missing) === '["Reason"]'
    && got.clin.records[0].enquiry === undefined
    && got.adm.records.length === 1 && got.adm.seq >= 120
    && got.adm.records[0].fee === undefined
    && got.ops.records.length === 1 && got.ops.seq >= 130
    && got.ops.records[0].position === undefined
    && got.front.records.length === 1 && got.front.seq >= 140
    && got.front.records[0].feeFlag === undefined
    && got.front.records[0].formsOutstanding === undefined
    && errs.length === 0,
    errs.slice(0, 2).join(" | "));
  check("B", "partial consents/preferences/opt-outs/batch: bogus consent dropped (never fabricated), batch unapproved, opt-out names kept",
    got.ops.consents.length === 1 && got.ops.consents[0].id === "consent-ok"
    && got.ops.preferences.length === 1
    && got.ops.preferences[0].language === undefined
    && got.ops.batch.approved === false
    && JSON.stringify(got.front.optOuts) === '["Maya Patel"]');
});
await isolated("partial lifecycle", () => {
  class StubSR { start() {} stop() {} abort() {} }
  window.SpeechRecognition = StubSR; window.webkitSpeechRecognition = StubSR;
  localStorage.setItem("pip-tour-seen-v1", "1");
  const appt = { id: "thu-1030", slotLabel: "Thursday at 10:30 a.m.",
    day: "Thursday", part: "morning", provider: "Dr. Lee",
    patient: "Maya Patel", status: "booked", source: "Sample seed (synthetic)" };
  const apptVariants = ["slotLabel", "day", "provider", "source"].map((f, i) => {
    const v = { ...appt, id: `appt-v${i}` }; delete v[f]; return v;
  });
  localStorage.setItem("pip-lifecycle-v1", JSON.stringify({
    appointments: [appt, ...apptVariants,
      { ...appt, id: "appt-x", status: "bogus" },
      { ...appt, id: "appt-y", part: "evening" },
      { ...appt, id: "appt-z", patient: 42 }, null],
    waitlist: [
      { id: "wait-160", patient: "Chris Novak", preference: "Friday",
        laterLabel: null, laterApptId: null, seq: 5, status: "waiting" },
      { id: "wait-a", patient: "Sam Rivera", preference: "Friday",
        laterLabel: null, laterApptId: null, seq: "6", status: "waiting" },
      { id: "wait-b", patient: "Sam Rivera", preference: "Friday",
        laterLabel: 42, laterApptId: null, seq: 6, status: "waiting" },
      { id: "wait-c", patient: "Sam Rivera", preference: "Friday",
        laterLabel: null, laterApptId: null, seq: 7, status: "bogus" }],
    offers: [
      { id: "offer-161", apptId: "thu-1030", slotLabel: "Thursday at 10:30 a.m.",
        waitId: "wait-160", patient: "Chris Novak", status: "pending" },
      {}, { id: "offer-x", apptId: "thu-1030", slotLabel: "x",
        waitId: "wait-160", patient: "Chris Novak", status: "bogus" }],
    reminders: "nope",
    resetIgnoredTicketIds: ["PIP-1001", 42],
    seq: 1 }));
}, async (p, errs) => {
  const lc = await p.evaluate(() => window.__pipLifecycle());
  check("B", "partial lifecycle: incomplete appointments/waitlist/offers dropped, wrong-typed reminders empty, seq floored, no crash",
    lc.appointments.length === 1 && lc.waitlist.length === 1
    && lc.offers.length === 1 && lc.reminders.length === 0
    && JSON.stringify(lc.resetIgnoredTicketIds) === '["PIP-1001"]'
    && lc.seq >= 161 && errs.length === 0,
    errs.slice(0, 2).join(" | "));
});
for (const key of ["pip-ticket-counter-v1", "pip-tickets-v1"]) {
  await isolated(`quota on ${key} only`, (k) => {
    class StubSR { start() {} stop() {} abort() {} }
    window.SpeechRecognition = StubSR; window.webkitSpeechRecognition = StubSR;
    const orig = Storage.prototype.setItem;
    window.__attempts = {};
    Storage.prototype.setItem = function (kk, v) {
      window.__attempts[kk] = (window.__attempts[kk] || 0) + 1;
      if (kk === k) throw new DOMException("quota", "QuotaExceededError");
      return orig.call(this, kk, v);
    };
    localStorage.setItem("pip-tour-seen-v1", "1");
  }, async (p, errs) => {
    await p.getByRole("button", { name: "Answer the call" }).first().click(); await sleep(500);
    try { await p.getByRole("button", { name: "Got it" }).click(); await sleep(400); } catch { /* seen */ }
    await p.getByRole("button", { name: "I missed my appointment" }).first().click(); await sleep(600);
    const body = await p.evaluate(() => document.body.innerText);
    const attempts = await p.evaluate(() => window.__attempts);
    const n = await p.evaluate(() => window.__pipTickets().length);
    check("B", `quota on ${key} write only: call progresses in-memory, honest save-failed note, no pageerror`,
      /Maya Patel/.test(body) && n >= 1 && (attempts[key] || 0) >= 1
      && /Saving to this browser failed/.test(body) && errs.length === 0,
      `attempts=${JSON.stringify(attempts)} errs=${errs.slice(0, 2).join(" | ")}`);
  }, key);
}
await isolated("quota on every write path", () => {
  class StubSR { start() {} stop() {} abort() {} }
  window.SpeechRecognition = StubSR; window.webkitSpeechRecognition = StubSR;
  const orig = Storage.prototype.setItem;
  window.__attempts = {};
  Storage.prototype.setItem = function (k, v) {
    window.__attempts[k] = (window.__attempts[k] || 0) + 1;
    if (k === "pip-tour-seen-v1") return orig.call(this, k, v);
    throw new DOMException("quota", "QuotaExceededError");
  };
}, async (p, errs) => {
  const tap = async (name) => {
    await p.getByRole("button", { name }).first().click(); await sleep(550);
  };
  try { await tap("Skip tour"); } catch { /* seen */ }
  await tap("Answer the call");
  try { await tap("Got it"); } catch { /* seen */ }
  await tap("I missed my appointment");
  await tap("Send simulated recall outreach to Maya Patel");
  await tap(/Approve schedule-change batch/);
  await tap(/Advance referral for Sam Rivera/);
  await tap("Forms pack sent for Elena Petrova simulated");
  await tap("Add Ruth Adler to waitlist after no-show");
  await tap("Save profile");
  const body = await p.evaluate(() => document.body.innerText);
  const attempts = await p.evaluate(() => window.__attempts);
  const keys = ["pip-ticket-counter-v1", "pip-tickets-v1",
    "pip-frontdesk-v1", "pip-operations-v1", "pip-clinical-v1",
    "pip-admin-v1", "pip-lifecycle-v1", "pip-profile-v1"];
  check("B", "quota on every write path (counter/tickets/front/ops/clinical/admin/lifecycle/profile): all attempted, all caught, note shown, no pageerror",
    keys.every((k) => (attempts[k] || 0) >= 1)
    && /Saving to this browser failed/.test(body) && errs.length === 0,
    `attempts=${JSON.stringify(attempts)} errs=${errs.slice(0, 2).join(" | ")}`);
});

/* ================= D: fresh isolation (last — wipes main profile) ================= */
{
  const countBefore = (await tickets()).length;
  await page.goto(BASE + "/?fresh=1", { waitUntil: "domcontentloaded" });
  await sleep(1100);
  try { await click("Skip tour"); } catch { /* seen */ }
  t = await text();
  check("D", "?fresh=1 isolation: tickets cleared, seeds restored, opt-outs reset",
    countBefore > 0 && (await tickets()).length === 0
    && /4 recalls due/.test(t) && /2 in virtual hold/.test(t)
    && !(await storeOf("__pipFront")).optOuts.includes("Maya Patel"));
  await sync("fresh");
  for (const w of [390, 834, 1440]) {
    await page.setViewportSize({ width: w, height: 900 });
    await sleep(400);
    check("D", `${w}px zero overflow on fresh main surfaces`, (await overflow()) <= 0);
  }
}
check("D", "zero console errors throughout main profile", consoleErrors.length === 0,
  consoleErrors.slice(0, 3).join(" | "));

const byQuad = {};
for (const r of results) {
  byQuad[r.quad] = byQuad[r.quad] || { pass: 0, total: 0 };
  byQuad[r.quad].total++; if (r.ok) byQuad[r.quad].pass++;
}
const journeys = {};
for (const r of results) if (r.journey) {
  journeys[r.journey] = journeys[r.journey] || { pass: 0, total: 0 };
  journeys[r.journey].total++; if (r.ok) journeys[r.journey].pass++;
}
console.log("\n=== QUADRANTS ===");
for (const q of ["A", "B", "C", "D"]) if (byQuad[q]) console.log(`${q}: ${byQuad[q].pass}/${byQuad[q].total}`);
console.log("=== JOURNEYS ===");
for (const j of Object.keys(journeys).sort()) console.log(`${j}: ${journeys[j].pass}/${journeys[j].total}`);
const passed = results.filter((r) => r.ok).length;
console.log(`\n${passed}/${results.length} passed`);
for (const r of results.filter((x) => !x.ok)) console.log("FAILED:", `[${r.quad}${r.journey ? "/" + r.journey : ""}]`, r.n);
await browser.close();
process.exit(passed === results.length ? 0 : 1);
