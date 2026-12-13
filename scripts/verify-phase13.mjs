// Phase 13 builder probe: call-center operations resilience.
// Headless, stubbed SpeechRecognition, external routes aborted.
// Run: node scripts/verify-phase13.mjs [baseUrl]
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3198";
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
const store = () => page.evaluate(() => window.__pipOps());
const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const speak = async (phrase) => {
  await page.evaluate((p) => { window.__nextPhrase = p; }, phrase);
  const stop = page.getByRole("button", { name: "Listening… tap to stop" });
  if (await stop.count()) { await stop.first().click(); await sleep(300); }
  await click("Tap to speak"); await sleep(500);
};
const ops = async (kind, caller) =>
  (await tickets()).filter((x) => x.opsKind === kind && (!caller || x.caller === caller));
const openTicket = async (id) => {
  await page.locator("#tickets").scrollIntoViewIfNeeded();
  await page.locator("#tickets .ticket-item", { hasText: id }).first().click();
  await sleep(450);
};
const opsMenu = async () => { await click("Queue, messages & preferences"); };
const pickScenario = async (name) => {
  await page.locator(".scenario-picker button", { hasText: name }).first().click();
  await sleep(450);
};
const back = async () => { await click("Back to my call"); };

await page.goto(BASE + "/?fresh=1", { waitUntil: "domcontentloaded" });
await sleep(900);
try { await click("Skip tour"); } catch { /* seen */ }
let t = await text();
check("operations section + boundary copy", /call-center operations/i.test(t)
  && /nobody dropped, nobody silently\s+cancelled/.test(t)
  && /PIP does\s+not interpret and provides no\s+relay service/.test(t)
  && /No real telephony, voicemail, interpreter,\s+TTY\/relay or ASL service/.test(t));
check("seeded operations queues", /Chris Novak — Virtual hold position 1/.test(t)
  && /Tom Becker — Appointment message/.test(t)
  && /red-flag words, PIP did not assess/.test(t)
  && /Maya Patel — Dr\. Lee Thursday clinic unavailable/.test(t)
  && /Nadia Hassan — Service complaint/.test(t)
  && /Consent: Maya Patel → Alex Patel/.test(t)
  && /Status: revoked/.test(t));
check("command center operations summary", /Call-center operations queues \(simulated\)/.test(t)
  && /2 in virtual hold \/ awaiting callback when free/.test(t)
  && /3 voicemails awaiting callback/.test(t)
  && /4 schedule-change offers awaiting approval\/response \(nobody silently cancelled\)/.test(t));
check("mass board awaiting approval, response not offered yet",
  /batch awaiting staff approval/.test(t)
  && (await page.getByLabel("Simulated patient response accept offered time Maya Patel").count()) === 0);
check("desktop 1440 zero overflow", (await overflow()) <= 0);

/* ---- Maya call: menu, hold join/abandon/duplicate ---- */
await click("Answer the call");
try { await click("Got it"); } catch { /* seen */ }
await opsMenu();
t = await text();
check("ops menu boundary line exact",
  t.includes("I can help with the hold queue, voicemail, schedule changes, complaints, calling for someone else, language or accessibility preferences. This is simulated."));
await back();
check("menu abandon files nothing", (await tickets()).length === 0);
await opsMenu();
await click("Join the hold queue");
t = await text();
check("emergency screen first", /Before the queue: is this urgent\?/.test(t));
await click("Not urgent — show the queue");
t = await text();
check("honest position + wait + alternatives",
  /you would be position 3, about 6 simulated minutes — this is a simulated queue, not a real hold/.test(t)
  && /callback when free, or leave a voicemail instead/.test(t));
await click("Join virtual hold");
t = await text();
check("hold done line exact", t.includes("You're in the simulated virtual hold queue. You can leave any time"));
let list = await ops("hold", "Maya Patel");
check("hold ticket fields", list.length === 1
  && /In virtual hold — position 3/.test(list[0].opsState)
  && list[0].opsQueue === "Overflow queue — virtual hold"
  && /callback-when-free promise ticketed/.test(list[0].outcome));
await click("Keep holding");
t = await text();
check("keep holding restates position, never trapped",
  /still position 3/.test(t) && /never trapped/.test(t));
await click("Abandon hold — call me back");
t = await text();
check("hold abandon converts to callback promise",
  /left the simulated queue/.test(t) && /callback promise stays ticketed/.test(t));
list = await ops("hold", "Maya Patel");
check("abandoned hold ticket state + timeline", list.length === 1
  && /Hold abandoned — callback when free promised/.test(list[0].opsState)
  && list[0].timeline.some((e) => e.type === "hold-abandoned"));
await back();
await opsMenu();
await click("Join the hold queue");
await click("Not urgent — show the queue");
await click("Call me back when free instead");
t = await text();
check("duplicate hold/callback refused", /already queued for staff as ticket PIP-\d+/.test(t)
  && (await ops("hold", "Maya Patel")).length === 1);
await back();

/* ---- voicemail: safe-no, duplicate, safe-yes billing ---- */
await opsMenu();
await click("Leave a voicemail");
t = await text();
check("voicemail greeting exact", t.includes("You've reached the clinic's simulated voicemail. Please don't share real health information. If this is urgent, hang up and call 911."));
await click("Appointment message");
await click("Only say the clinic called");
await click("Please call me back about my appointment (sample message)");
t = await text();
check("voicemail confirm safe-to-leave wording",
  /only say the clinic called/.test(t) && /Nothing is recorded on a real voicemail system/.test(t));
await click("Leave this voicemail");
t = await text();
check("voicemail done line exact", t.includes("Your simulated voicemail is in the inbox with a callback promise."));
list = await ops("voicemail", "Maya Patel");
check("voicemail ticket safe-no recorded", list.length === 1
  && /Safe to leave a detailed message: no/.test(list[0].opsDetail)
  && list[0].opsQueue === "Voicemail inbox");
await back();
await opsMenu();
await click("Leave a voicemail");
await click("Appointment message");
await click("Safe to leave a detailed message");
await click("Please call me back about my appointment (sample message)");
await click("Leave this voicemail");
t = await text();
check("duplicate voicemail refused", /already queued for staff/.test(t)
  && (await ops("voicemail", "Maya Patel")).length === 1);
await back();
await opsMenu();
await click("Leave a voicemail");
await click("Billing message");
await click("Safe to leave a detailed message");
await click("Please call me back about a bill (sample message)");
await click("Leave this voicemail");
check("second voicemail category filed", (await ops("voicemail", "Maya Patel")).length === 2);
await back();

/* ---- mass before approval (in-call) ---- */
await opsMenu();
await click("Respond to a schedule-change offer");
t = await text();
check("mass pre-approval: not cancelled, no offer yet",
  /staff haven't approved the schedule change yet/.test(t)
  && /Your appointment is not cancelled/.test(t)
  && (await btn("Accept the offered time").count()) === 0);
await back();

/* ---- complaints: service, duplicate, care, feedback ---- */
await opsMenu();
await click("Complaint or feedback");
t = await text();
check("complaint intake empathetic, no judgement", /sorry you've had a difficult experience/.test(t)
  && /PIP doesn't judge complaints/.test(t));
await click("Service complaint");
await click("Long wait and phone queue (sample detail)");
t = await text();
check("complaint confirm: manager promise + CPSO neutral, no admission",
  /manager queue with a callback within 2 business days/.test(t)
  && /College of Physicians and Surgeons of Ontario/.test(t)
  && !/our fault|we admit|liable|liability admitted/i.test(t));
await click("Send to the manager queue");
t = await text();
check("complaint done line exact", t.includes("I've ticketed this for the manager queue with a callback promise."));
list = await ops("complaint", "Maya Patel");
check("complaint ticket manager queue", list.length === 1
  && list[0].opsQueue === "Manager queue — complaints"
  && /no admission or liability wording/.test(list[0].outcome));
await back();
await opsMenu();
await click("Complaint or feedback");
await click("Service complaint");
await click("Long wait and phone queue (sample detail)");
await click("Send to the manager queue");
t = await text();
check("duplicate complaint refused", /already queued for staff/.test(t)
  && (await ops("complaint", "Maya Patel")).length === 1);
await back();
await opsMenu();
await click("Complaint or feedback");
await click("Care complaint");
await click("Concern about care I received (sample detail)");
await click("Send to the manager queue");
await back();
await opsMenu();
await click("Complaint or feedback");
await click("Positive feedback");
await click("Staff were kind and helpful (sample detail)");
await click("Send to the manager queue");
list = await ops("complaint", "Maya Patel");
check("care complaint + feedback filed", list.length === 3
  && list.some((x) => x.opsQueue === "Manager queue — feedback"));
await back();

/* ---- non-patient: wrong/vendor/dup/insurer/clinic/solicitor ---- */
const beforeNp = (await tickets()).length;
await opsMenu();
await click("I'm not a patient");
await click("Wrong number");
t = await text();
check("wrong number polite close, no ticket, nothing disclosed",
  /no patient information was shared/.test(t)
  && (await tickets()).length === beforeNp
  && (await store()).records.some((r) => r.category === "Wrong number" && r.closed));
await back();
await opsMenu();
await click("I'm not a patient");
await click("Vendor or delivery");
await click("Delivery for the office (sample message)");
t = await text();
check("vendor done line exact", t.includes("I can't share patient information, but I've passed your message to the office."), t.slice(t.indexOf("Thanks for calling"), t.indexOf("Thanks for calling") + 160));
await back();
await opsMenu();
await click("I'm not a patient");
await click("Vendor or delivery");
await click("Delivery for the office (sample message)");
t = await text();
check("duplicate vendor message refused", /already queued for staff/.test(t));
await back();
await opsMenu();
await click("I'm not a patient");
await click("Insurer, lawyer or employer");
t = await text();
check("insurer consent gate confirms nothing",
  /can't confirm whether anyone is a patient/.test(t)
  && /without the patient's signed consent/.test(t));
await click("Records request — consent gate (sample message)");
list = await ops("non-patient");
check("insurer ticket privacy review", list.some((x) =>
  x.opsQueue === "Privacy review — third-party requests"
  && /nothing confirmed/.test(x.opsDetail)));
await back();
await opsMenu();
await click("I'm not a patient");
await click("Another clinic or lab");
t = await text();
check("other clinic circle-of-care wording",
  /Staff verify circle-of-care before anything is shared — PIP shares nothing/.test(t));
await click("Message for the care team (sample message)");
await back();
await opsMenu();
await click("I'm not a patient");
await click("Sales / solicitor");
await click("Sales offer (sample message)");
t = await text();
check("solicitor declined politely, resolved ticket",
  /doesn't take sales calls/.test(t)
  && (await ops("non-patient")).some((x) => /Solicitor declined politely/.test(x.opsState)
    && x.status === "Resolved"));
await back();

/* ---- proxy: consent present / absent / revoked / duplicate ---- */
await opsMenu();
await click("Calling for someone else");
await click("Calling for Maya Patel");
await click("I'm Alex Patel, caregiver code 4417");
t = await text();
check("proxy consent on file + scope limits",
  /Recorded consent is on file for Alex Patel/.test(t)
  && /doesn't extend to results or records/.test(t));
await click("Appointment help for Maya Patel");
list = await ops("proxy", "Maya Patel");
check("proxy appointment help under consent ticketed", list.some((x) =>
  x.opsQueue === "Caregiver / proxy — consent on file"
  && /scope honoured/.test(x.opsDetail)));
await back();
await opsMenu();
await click("Calling for someone else");
await click("Calling for Sam Rivera");
t = await text();
check("proxy no consent line exact", t.includes("I can't share or change anything for that person without recorded consent on file."));
check("no appointment-help chip without consent",
  (await btn("Appointment help for Sam Rivera").count()) === 0);
await click("Leave a message for staff review");
list = (await tickets()).filter((x) => x.opsKind === "proxy" && /Sam Rivera/.test(x.opsDetail || ""));
check("proxy message-only ticket, nothing disclosed", list.length === 1
  && /Message taken only — no consent on file/.test(list[0].opsState)
  && /nothing disclosed or changed/.test(list[0].outcome),
  `${list.length} tickets: ${list.map((x) => x.opsState).join(" | ")}`);
await back();
await opsMenu();
await click("Calling for someone else");
await click("Calling for Sam Rivera");
await click("Leave a message for staff review");
t = await text();
check("duplicate proxy message refused", /already queued for staff/.test(t));
await back();
await opsMenu();
await click("Calling for someone else");
await click("Calling for Grace Liu");
t = await text();
check("proxy revoked consent honoured", /Consent for Grace Liu was revoked/.test(t)
  && /message for staff review instead/.test(t));
await click("Leave a message for staff review");
check("revoked proxy message-only ticket",
  (await tickets()).some((x) => x.opsKind === "proxy" && /Consent revoked — honoured/.test(x.opsDetail || "")));
await back();

/* ---- language + accessibility: file, duplicate, update ---- */
await opsMenu();
await click("Language or interpreter");
await click("French");
await click("Book a human interpreter for my visit");
t = await text();
check("language confirm: PIP does not interpret", /PIP does not interpret/.test(t)
  && /staff book a human interpreter/.test(t));
await click("Record my language preference");
t = await text();
check("language done line exact", t.includes("PIP does not interpret. This is simulated."));
list = await ops("language", "Maya Patel");
check("interpreter booking task ticket", list.length === 1
  && /Interpreter booking task — staff book a human interpreter/.test(list[0].opsState));
await back();
await opsMenu();
await click("Language or interpreter");
await click("French");
await click("Book a human interpreter for my visit");
await click("Record my language preference");
t = await text();
check("duplicate language task refused", /already queued for staff/.test(t)
  && (await ops("language", "Maya Patel")).length === 1);
await back();
await opsMenu();
await click("Language or interpreter");
await click("Spanish");
await click("Interpreter for callbacks too");
await click("Record my language preference");
check("language preference update replaces persisted preference",
  (await store()).preferences.find((x) => x.patient === "Maya Patel")?.language === "Spanish"
  && (await ops("language", "Maya Patel")).length === 2);
await back();
await opsMenu();
await click("Accessibility preferences");
await click("Large print");
await click("Support person will come with me");
t = await text();
check("accessibility confirm: no fake TTY/ASL", /can't connect TTY or relay, or provide ASL/.test(t));
await click("Record my accessibility preference");
t = await text();
check("accessibility done line exact", t.includes("PIP can't connect TTY or relay, or provide ASL, in this demo."));
await back();
await opsMenu();
await click("Accessibility preferences");
await click("Large print");
await click("Support person will come with me");
await click("Record my accessibility preference");
t = await text();
check("duplicate accessibility task refused", /already queued for staff/.test(t));
await back();
await opsMenu();
await click("Accessibility preferences");
await click("TTY / relay note");
await click("No support person");
await click("Record my accessibility preference");
check("accessibility preference update persisted",
  (await store()).preferences.find((x) => x.patient === "Maya Patel")?.accessibility === "TTY / relay note");
await back();

/* ---- voice discipline + urgent interrupt ---- */
await opsMenu();
await speak("banana smoothie please");
t = await text();
check("non-whitelist voice clarifies, menu stays",
  /didn't match any reply/.test(t) && /Join the hold queue/.test(t));
await speak("Leave a voicemail");
t = await text();
check("exact chip voice commits to voicemail greeting",
  /simulated voicemail/.test(t) && /Appointment message/.test(t));
await click("This is urgent");
t = await text();
check("voicemail urgent chip leaves to Phase 9, not voicemail",
  /hang up and call 911 now/.test(t));
await click("Not an emergency — back to my call");
await opsMenu();
await speak("I have urgent symptoms");
t = await text();
check("urgent voice interrupts operations to Phase 9",
  /hang up and call 911 now/.test(t));
await click("Not an emergency — back to my call");
await click("Try another scenario");

/* ---- Sam: mass no-offer, safety complaints, consent capture ---- */
await pickScenario("Reschedule / cancel");
await click("Answer the call");
try { await click("Got it"); } catch { /* seen */ }
await opsMenu();
await click("Respond to a schedule-change offer");
t = await text();
check("Sam has no schedule-change offer, nothing cancelled",
  /no schedule-change offer for you/.test(t) && /nothing of yours was cancelled/.test(t));
await back();
await opsMenu();
await click("Complaint or feedback");
await click("Safety complaint");
await click("Someone may be unsafe right now");
t = await text();
check("urgent safety complaint to human + Phase 9 immediately",
  /hang up and call 911 now/.test(t)
  && (await ops("complaint", "Sam Rivera")).some((x) => x.priority === "Urgent"
    && /Urgent safety complaint — human immediately/.test(x.opsState)));
await click("Not an emergency — back to my call");
await opsMenu();
await click("Complaint or feedback");
await click("Safety complaint");
await click("No one is unsafe right now");
await click("Safety concern at the clinic (sample detail)");
await click("Send to the manager queue");
check("safety complaint not-unsafe to manager queue",
  (await ops("complaint", "Sam Rivera")).length === 2);
await back();
/* consent capture: identity fail records nothing */
await opsMenu();
await click("Calling for someone else");
await click("Record who may call for me");
await click("I'm Maya Patel, reference 1042");
t = await text();
check("consent capture identity mismatch records nothing",
  /haven't recorded any consent/.test(t)
  && !(await store()).consents.some((c) => c.patient === "Sam Rivera"));
await back();
await opsMenu();
await click("Calling for someone else");
await click("Record who may call for me");
await click("I'm Sam Rivera, reference 2077");
await click("Jordan Lee (sample caregiver)");
await click("Messages only");
t = await text();
check("consent captured pending staff confirmation",
  /becomes active only after staff confirm/.test(t)
  && (await store()).consents.some((c) => c.patient === "Sam Rivera" && c.status === "pending"));
await back();
/* pending consent is not active yet */
await opsMenu();
await click("Calling for someone else");
await click("Calling for Sam Rivera");
t = await text();
check("pending consent not treated as on file",
  t.includes("without recorded consent on file"));
await back();
/* hold callback-instead branch (Sam) */
await opsMenu();
await click("Join the hold queue");
await click("Not urgent — show the queue");
await click("Call me back when free instead");
t = await text();
check("callback-when-free instead of holding",
  /staff will call you back when free/.test(t)
  && (await ops("hold", "Sam Rivera")).some((x) => /Callback when free requested/.test(x.opsState)));
await back();
await click("Try another scenario");

/* ---- Jordan: hold -> voicemail instead ---- */
await pickScenario("New-patient booking");
await click("Answer the call");
try { await click("Got it"); } catch { /* seen */ }
await opsMenu();
await click("Join the hold queue");
await click("Not urgent — show the queue");
await click("Join virtual hold");
await click("Leave a voicemail instead");
await click("Other message");
await click("Safe to leave a detailed message");
await click("Please call me back when you can (sample message)");
await click("Leave this voicemail");
check("hold converted to voicemail, hold place released",
  (await ops("voicemail", "Jordan Lee")).length === 1
  && (await ops("hold", "Jordan Lee")).some((x) => /Hold left — voicemail instead/.test(x.opsState)
    && x.status === "Resolved"));
await back();
await click("Try another scenario");

/* ---- staff: consent confirm, then proxy honours scope ---- */
await page.locator("#operations").scrollIntoViewIfNeeded();
await clickLabel("Confirm consent for Sam Rivera simulated");
t = await text();
check("staff confirms consent active", /Consent for Sam Rivera confirmed by staff/.test(t)
  && (await store()).consents.find((c) => c.patient === "Sam Rivera")?.status === "active");
await page.evaluate(() => window.scrollTo(0, 0));
await pickScenario("Missed appointment");
await click("Answer the call");
try { await click("Got it"); } catch { /* seen */ }
await opsMenu();
await click("Calling for someone else");
await click("Calling for Sam Rivera");
await click("I'm Jordan Lee, caregiver code 5528");
t = await text();
check("confirmed consent honoured, messages-only scope",
  /Recorded consent is on file for Jordan Lee/.test(t)
  && (await btn("Appointment help for Sam Rivera").count()) === 0
  && (await btn("Leave a message for Sam Rivera").count()) >= 1);
await click("Leave a message for Sam Rivera");
check("proxy message under confirmed consent ticketed",
  (await tickets()).some((x) => x.opsKind === "proxy"
    && /Caregiver message for Sam Rivera/.test(x.opsDetail || "")
    && x.opsQueue === "Caregiver / proxy — consent on file"));
await back();
await click("Try another scenario");

/* ---- mass board: approve (double-tap), partial, complete ---- */
await page.locator("#operations").scrollIntoViewIfNeeded();
await page.evaluate(() => {
  const el = document.querySelector('[aria-label="Approve schedule-change batch and send offers simulated"]');
  el.click(); el.click();
});
await sleep(700);
t = await text();
check("batch approved once, offers out, nobody cancelled",
  /batch approved by staff \(simulated\)/.test(t)
  && /Offer sent — awaiting patient response; appointment not cancelled/.test(t)
  && (await ops("mass-reschedule")).length === 4);
await clickLabel("Simulated patient response accept offered time Nadia Hassan");
await clickLabel("Simulated patient response join waitlist Tom Becker");
await clickLabel("Simulated patient response decline offer Grace Liu");
t = await text();
check("partial responses: batch still open, decline not cancelled",
  /Rebooked to Friday at 9:00 a\.m\./.test(t)
  && /Waitlist after provider schedule change/.test(t)
  && /Declined offer — not cancelled; staff callback/.test(t)
  && /1 schedule-change offer awaiting approval\/response/.test(t));
check("second response not offered after outcome",
  (await page.getByLabel("Simulated patient response accept offered time Nadia Hassan").count()) === 0);
/* Maya responds in-call */
await page.evaluate(() => window.scrollTo(0, 0));
await pickScenario("Missed appointment");
await click("Answer the call");
try { await click("Got it"); } catch { /* seen */ }
await opsMenu();
await click("Respond to a schedule-change offer");
t = await text();
check("Maya offer in-call with choices, not cancelled",
  /appointment is not cancelled/.test(t) && /accept Thursday at 3:30 p\.m\./.test(t));
await click("Accept the offered time");
t = await text();
check("Maya accepts offered time in-call", /Rebooked to Thursday at 3:30 p\.m\./.test(t));
await back();
await opsMenu();
await click("Respond to a schedule-change offer");
t = await text();
check("second in-call response restates outcome, no chips",
  /already responded/.test(t) && (await btn("Accept the offered time").count()) === 0);
await back();
await click("Try another scenario");
await page.locator("#operations").scrollIntoViewIfNeeded();
await clickLabel("Staff follow-up completed for Tom Becker simulated");
await clickLabel("Staff follow-up completed for Grace Liu simulated");
t = await text();
check("mass batch complete: 4 of 4 outcomes, 0 open",
  /4 of 4 outcomes recorded/.test(t) && /0 schedule-change offers awaiting approval\/response/.test(t));

/* ---- voicemail staff: schedule -> Phase 7 callback scene ---- */
list = await ops("voicemail", "Maya Patel");
const vmTicket = list.find((x) => /Appointment message/.test(x.opsDetail));
await clickLabel("Schedule voicemail callback for Maya Patel simulated");
await clickLabel("Schedule voicemail callback for Maya Patel simulated");
t = await text();
check("double voicemail schedule refused", /already scheduled for that voicemail/.test(t));
list = await ops("voicemail", "Maya Patel");
const vmAfter = list.find((x) => x.id === vmTicket.id);
check("voicemail callback tied to ticket (slot + purpose)",
  vmAfter.status === "Scheduled" && !!vmAfter.callbackAt
  && vmAfter.callbackPurpose === "Voicemail callback — Appointment message"
  && /only say the clinic called/.test(vmAfter.outcome));
await openTicket(vmTicket.id);
await click("Simulate callback call");
await sleep(600);
t = await text();
check("Phase 7 callback scene runs on voicemail ticket",
  /calling back as agreed/.test(t));
await click("I need help with something else");
await sleep(600);
list = await ops("voicemail", "Maya Patel");
check("callback scene completion logged on same ticket",
  !!list.find((x) => x.id === vmTicket.id)?.callbackCompletedAt);
await page.locator("#operations").scrollIntoViewIfNeeded();
await clickLabel("Voicemail callback completed for Maya Patel simulated");
await clickLabel("Voicemail callback completed for Tom Becker simulated");
t = await text();
check("red-flag voicemail urgent callback completed",
  /Urgent callback completed by staff/.test(t)
  && (await ops("voicemail", "Tom Becker")).some((x) => x.status === "Resolved"
    && x.priority === "Urgent"));
await clickLabel("Voicemail callback completed for Grace Liu simulated");
await clickLabel("Voicemail callback completed for Elena Petrova simulated");
await clickLabel("Voicemail callback completed for Maya Patel simulated");
await clickLabel("Voicemail callback completed for Jordan Lee simulated");
t = await text();
check("voicemail inbox cleared", /0 voicemails awaiting callback/.test(t));

/* ---- hold staff actions ---- */
await clickLabel("Caller reached hold complete for Chris Novak simulated");
await clickLabel("No answer retry callback for Ruth Adler simulated");
await clickLabel("No answer retry callback for Ruth Adler simulated");
t = await text();
check("double no-answer retry refused", /retry callback is already queued/.test(t));
await clickLabel("Callback when free completed for Ruth Adler simulated");
await clickLabel("Callback when free completed for Maya Patel simulated");
await clickLabel("Callback when free completed for Sam Rivera simulated");
t = await text();
check("hold queue cleared, promises kept", /0 in virtual hold/.test(t));

/* ---- complaint staff actions ---- */
await clickLabel("Manager callback completed for Nadia Hassan simulated");
await clickLabel("Manager callback completed for Nadia Hassan simulated");
t = await text();
check("double manager callback refused", /manager callback was already completed/.test(t));
for (const who of ["Nadia Hassan", "Maya Patel", "Maya Patel", "Maya Patel", "Sam Rivera", "Sam Rivera"])
  await clickLabel(`Manager review completed for ${who} simulated`);
t = await text();
check("complaints reviewed by manager, queue cleared",
  /0 complaint\/feedback in the manager queue/.test(t)
  && (await ops("complaint")).every((x) => x.status === "Resolved"));

/* ---- non-patient / proxy / language / accessibility staff ---- */
await clickLabel("Non-patient follow-up completed for Vendor caller — office supplies (simulated) simulated");
await clickLabel("Non-patient follow-up completed for Vendor caller (simulated) simulated");
await clickLabel("Non-patient follow-up completed for Insurer caller (simulated) simulated");
await clickLabel("Non-patient follow-up completed for Insurer/lawyer/employer caller (simulated) simulated");
await clickLabel("Non-patient follow-up completed for Other clinic/lab caller (simulated) simulated");
t = await text();
check("non-patient queue cleared", /0 non-patient messages open/.test(t));
for (let i = 0; i < 8; i++) {
  const el = page.getByLabel(/Proxy staff review completed for .* simulated/).first();
  if ((await el.count()) === 0) break;
  await el.click(); await sleep(450);
}
t = await text();
check("proxy queue cleared", /0 caregiver\/proxy items open/.test(t));
for (let i = 0; i < 4; i++) {
  const el = page.getByLabel(/Language task completed for .* simulated/).first();
  if ((await el.count()) === 0) break;
  await el.click(); await sleep(450);
}
for (let i = 0; i < 4; i++) {
  const el = page.getByLabel(/Accessibility format arranged for .* simulated/).first();
  if ((await el.count()) === 0) break;
  await el.click(); await sleep(450);
}
t = await text();
check("language/accessibility tasks closed, preferences stay on file",
  /0 language\/interpreter tasks open/.test(t)
  && /0 accessibility tasks open/.test(t)
  && /Maya Patel — language preference on file: Spanish/.test(t)
  && /Maya Patel — accessibility preference on file: TTY \/ relay note/.test(t));

/* ---- revoke consent, flow honours it ---- */
await clickLabel("Revoke consent for Maya Patel simulated");
await page.evaluate(() => window.scrollTo(0, 0));
await pickScenario("Missed appointment");
await click("Answer the call");
try { await click("Got it"); } catch { /* seen */ }
await opsMenu();
await click("Calling for someone else");
await click("Calling for Maya Patel");
t = await text();
check("revoked consent honoured in proxy flow",
  /Consent for Maya Patel was revoked/.test(t)
  && (await btn("Appointment help for Maya Patel").count()) === 0);
await back();

/* ---- generic resolve sync (complaint) ---- */
await opsMenu();
await click("Complaint or feedback");
await click("Service complaint");
await click("Long wait and phone queue (sample detail)");
await click("Send to the manager queue");
await back();
await click("Try another scenario");
list = await ops("complaint", "Maya Patel");
const genTicket = list.find((x) => /Complaint filed/.test(x.opsState));
t = await text();
check("generic-resolve precondition: complaint counted",
  !!genTicket && /1 complaint\/feedback in the manager queue/.test(t));
await openTicket(genTicket.id);
await click("Mark resolved");
await sleep(600);
t = await text();
list = await ops("complaint", "Maya Patel");
const genAfter = list.find((x) => x.id === genTicket.id);
check("generic resolve closes ops record + count, no review implied",
  genAfter.status === "Resolved" && /Closed by staff from inbox/.test(genAfter.opsState)
  && /0 complaint\/feedback in the manager queue/.test(t)
  && /complaint-review, consent or cancellation decision/.test(genAfter.outcome)
  && (await store()).records.find((r) => r.ticketId === genTicket.id).closed === true);

/* ---- search / export / downloads ---- */
await page.locator("#tickets").scrollIntoViewIfNeeded();
await page.getByLabel("Search tickets by caller, ticket number, or keyword").fill("voicemail callback");
await sleep(400);
t = await text();
check("search finds operations tickets", /Operations \(voicemail\)/.test(t));
await page.getByLabel("Search tickets by caller, ticket number, or keyword").fill("");
const csv = await page.evaluate(() => window.__pipExportCsv());
const json = JSON.parse(await page.evaluate(() => window.__pipExportJson()));
check("CSV operations columns + values",
  /Operations kind,Operations state,Operations queue,Operations detail,Operations turnaround/.test(csv)
  && /mass-reschedule,Rebooked to Thursday at 3:30/.test(csv));
check("JSON operations keys", json.some((x) => x.opsKind === "complaint"
    && x.opsQueue === "Manager queue — complaints")
  && json.every((x) => "opsKind" in x && "opsTurnaround" in x));
await page.locator("#dashboard").scrollIntoViewIfNeeded();
const [dl] = await Promise.all([page.waitForEvent("download"), click("Download CSV")]);
check("real CSV download has operations fields",
  fs.readFileSync(await dl.path(), "utf8").includes("Operations kind"));
const [dl2] = await Promise.all([page.waitForEvent("download"), click("Download JSON")]);
check("real JSON download has operations fields",
  fs.readFileSync(await dl2.path(), "utf8").includes('"opsKind"'));

/* ---- persistence + two-tab sync ---- */
const before = (await tickets()).length;
await page.reload({ waitUntil: "domcontentloaded" });
await sleep(900);
check("persistence across reload (tickets, preferences, batch)",
  (await tickets()).length === before
  && (await store()).preferences.find((x) => x.patient === "Maya Patel")?.language === "Spanish"
  && (await store()).batch.approved === true);
/* file a fresh accessibility task, close it from a second tab */
await page.evaluate(() => window.scrollTo(0, 0));
await pickScenario("Missed appointment");
await click("Answer the call");
try { await click("Got it"); } catch { /* seen */ }
await opsMenu();
await click("Accessibility preferences");
await click("Quiet waiting area");
await click("No support person");
await click("Record my accessibility preference");
await back();
await click("Try another scenario");
const page2 = await ctx.newPage();
await page2.goto(BASE + "/", { waitUntil: "domcontentloaded" });
await sleep(900);
await page2.locator("#operations").scrollIntoViewIfNeeded();
await page2.getByLabel("Accessibility format arranged for Maya Patel simulated").first().click();
await sleep(700);
check("two-tab operations sync", (await store()).records
  .some((r) => r.kind === "accessibility" && /Quiet waiting area/.test(r.detail)
    && /Format\/support arranged/.test(r.state)));
await page2.close();

/* ---- fresh reset ---- */
await page.goto(BASE + "/?fresh=1", { waitUntil: "domcontentloaded" });
await sleep(900);
try { await click("Skip tour"); } catch { /* seen */ }
t = await text();
check("fresh link resets operations store to seed",
  (await tickets()).length === 0
  && /2 in virtual hold \/ awaiting callback when free/.test(t)
  && /4 schedule-change offers awaiting approval\/response/.test(t)
  && (await store()).batch.approved === false);

/* ---- Kokoro lines present + sizes ---- */
const lineIds = ["ops-menu", "hold-done", "voicemail-greeting", "voicemail-done",
  "complaint-done", "nonpatient-done", "proxy-no-consent", "language-done",
  "accessibility-done"];
let voiceOk = true; const sizes = [];
for (const pack of ["warm-us", "warm-uk", "calm"]) {
  for (const id of lineIds) {
    const f = `public/voices/${pack}/${id}.mp3`;
    if (!fs.existsSync(f)) { voiceOk = false; continue; }
    const size = fs.statSync(f).size; sizes.push(size);
    if (size >= 92160 || size < 5000) voiceOk = false;
  }
}
check("Kokoro x3 lines present, each < cap", voiceOk && sizes.length === 27,
  `${sizes.length} files, ${sizes.length ? Math.min(...sizes) : 0}-${sizes.length ? Math.max(...sizes) : 0} B`);
check("spec lines = shipped text (spot)",
  fs.readFileSync("docs/PHASE13.md", "utf8").includes("Queue, messages & preferences")
  && fs.readFileSync("app/operations.tsx", "utf8").includes("PIP does not interpret"));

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
