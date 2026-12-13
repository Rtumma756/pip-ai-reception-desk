// Phase 12 builder probe: admin, coverage & money + N1 generic-
// resolve sync. Headless, stubbed SpeechRecognition, external
// routes aborted. Run: node scripts/verify-phase12.mjs [baseUrl]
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
const store = () => page.evaluate(() => window.__pipAdmin());
const clinicalStore = () => page.evaluate(() => window.__pipClinical());
const lifecycleStore = () => page.evaluate(() => window.__pipLifecycle());
const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const speak = async (phrase) => {
  await page.evaluate((p) => { window.__nextPhrase = p; }, phrase);
  const stop = page.getByRole("button", { name: "Listening… tap to stop" });
  if (await stop.count()) { await stop.first().click(); await sleep(300); }
  await click("Tap to speak"); await sleep(500);
};
const admin = async (kind, caller) =>
  (await tickets()).filter((x) => x.adminKind === kind && (!caller || x.caller === caller));
const openTicket = async (id) => {
  await page.locator("#tickets").scrollIntoViewIfNeeded();
  await page.locator("#tickets .ticket-item", { hasText: id }).first().click();
  await sleep(450);
};
const adminMenu = async () => { await click("Admin, coverage or fees"); };
const pickScenario = async (name) => {
  await page.locator(".scenario-picker button", { hasText: name }).first().click();
  await sleep(450);
};

await page.goto(BASE + "/?fresh=1", { waitUntil: "domcontentloaded" });
await sleep(900);
try { await click("Skip tour"); } catch { /* seen */ }
let t = await text();
check("admin section + boundary copy", /admin, coverage & money/i.test(t)
  && /never\s+waives or charges a fee, never releases records, and\s+never takes payment/.test(t)
  && /no card details are ever asked\s+for/.test(t));
check("seeded admin queues", /Elena Petrova — Demographics/.test(t)
  && /Nadia Hassan — Missed-appointment fee waiver review/.test(t)
  && /Chris Novak — Copy of my records/.test(t)
  && /Ruth Adler — Phone:/.test(t));
check("sample fee schedule display from settings",
  /Sample fee schedule \(simulated\)/.test(t)
  && /Missed-appointment fee — \$40 \(sample\)/.test(t)
  && /Copy of records — \$30 \(sample\)/.test(t)
  && /Form completion — \$25 \(sample\)/.test(t)
  && /Uninsured visit — \$75 \(sample\)/.test(t));
check("command center admin summary", /Admin, coverage & money queues \(simulated\)/.test(t)
  && /1 new-patient intake open/.test(t) && /2 missed-fee\/waiver reviews open/.test(t));
check("no card-detail fields anywhere in DOM",
  (await page.evaluate(() => [...document.querySelectorAll("input,textarea,select")]
    .filter((el) => /card|cvc|cvv|expiry|bank|password/i.test(
      `${el.getAttribute("aria-label") || ""} ${el.getAttribute("placeholder") || ""} ${el.getAttribute("name") || ""}`)).length)) === 0);
check("desktop 1440 zero overflow", (await overflow()) <= 0);

/* ---- Maya call: menu abandon, intake, duplicate ---- */
await click("Answer the call");
try { await click("Got it"); } catch { /* seen */ }
await adminMenu();
t = await text();
check("admin menu boundary line exact",
  /I can't verify coverage, waive fees, release records, or take payment\./.test(t));
await click("Back to my call");
check("menu abandon files nothing", (await tickets()).length === 0);
await adminMenu();
await click("New-patient intake");
await click("My details are as stated (synthetic)");
t = await text();
check("coverage ask says no health-card number, can't verify",
  /don't share a health-card number — PIP can't verify coverage/.test(t));
await click("Extended health (sample)");
await click("Maplewood Pharmacy (simulated)");
await click("Transfer my records (simulated)");
t = await text();
check("intake confirm summary + forms list",
  /coverage: Extended health \(sample\)/.test(t)
  && /Forms to complete before your first visit: intake form, privacy consent, records-transfer consent/.test(t)
  && /No health-card number was asked for/.test(t));
await click("Send intake checklist");
t = await text();
check("intake done line exact", t.includes("Your intake checklist is filed for the front desk"));
let list = await admin("intake", "Maya Patel");
check("intake ticket fields + transfer task",
  list.length === 1 && list[0].assignee === "Priya — Reception"
  && /Intake checklist filed — forms outstanding/.test(list[0].adminState)
  && list[0].adminQueue === "New-patient intake"
  && /Records transfer: Transfer my records/.test(list[0].adminDetail)
  && /no health-card number was asked for/.test(list[0].outcome));
await click("Back to my call");
await adminMenu();
await click("New-patient intake");
await click("Staff to confirm my details");
await click("Not sure — staff to check");
await click("Another pharmacy");
await click("No records to transfer");
await click("Send intake checklist");
t = await text();
check("duplicate intake refused with ticket reference",
  /already queued for staff as ticket PIP-\d+/.test(t)
  && (await admin("intake", "Maya Patel")).length === 1);
await click("Back to my call");

/* ---- billing: coverage / quote / receipt / dispute ---- */
await adminMenu();
await click("Coverage or billing question");
t = await text();
check("billing menu quotes sample schedule + can't verify",
  /PIP can't verify coverage or OHIP eligibility/.test(t)
  && /missed appointment \$40, copy of records \$30, form completion \$25, uninsured visit \$75/.test(t));
await click("Is my visit covered?");
t = await text();
check("coverage done line — no eligibility answer",
  t.includes("PIP can't verify coverage or OHIP eligibility — staff check your coverage"));
list = await admin("billing", "Maya Patel");
check("coverage ticket staff-review", list.length === 1
  && /Coverage question — staff to verify/.test(list[0].adminState)
  && /cannot verify coverage or OHIP/.test(list[0].outcome));
await click("Back to my call");
await adminMenu();
await click("Coverage or billing question");
await click("What does an uninsured service cost?");
t = await text();
check("quote from sample schedule only",
  /From the sample fee schedule: an uninsured visit is \$75, form completion \$25, a copy of records \$30, and a missed appointment \$40/.test(t)
  && /staff confirm the final amount, and PIP never takes payment/.test(t));
list = await admin("billing", "Maya Patel");
check("quote ticket fee field", list.some((x) => /Fee quote given from sample schedule/.test(x.adminState)
  && /\$75/.test(x.adminFee || "")));
await click("Back to my call");
await adminMenu();
await click("Coverage or billing question");
await click("I need a receipt");
await click("Back to my call");
await adminMenu();
await click("Coverage or billing question");
await click("I dispute a charge");
t = await text();
check("receipt + dispute tickets", /PIP never adjusts a charge/.test(t)
  && (await admin("billing", "Maya Patel")).length === 4);
await click("Back to my call");
await adminMenu();
await click("Coverage or billing question");
await click("Is my visit covered?");
t = await text();
check("duplicate coverage enquiry refused", /already queued for staff/.test(t)
  && (await admin("billing", "Maya Patel")).length === 4);
await click("Back to my call");

/* ---- waiver: identity mismatch, then verified request ---- */
await adminMenu();
await click("Missed-appointment fee");
t = await text();
check("identity ask line exact (reused recording text)",
  t.includes("please state your full name and your case reference. Please don't share a health-card number."));
await click("I'm Sam Rivera, reference 2077");
t = await text();
check("waiver identity mismatch fails, nothing disclosed",
  /couldn't verify those details, so I can't share or change any account/.test(t));
list = await admin("waiver", "Maya Patel");
check("mismatch enquiry ticket identity failed",
  list.length === 1 && list[0].identityState === "failed"
  && /nothing disclosed/.test(list[0].adminDetail));
await click("Back to my call");
await adminMenu();
await click("Missed-appointment fee");
await click("I'm Maya Patel, reference 1042");
t = await text();
check("verified waiver menu states sample fee + human decision",
  /sample missed-appointment fee is \$40 from the sample fee schedule/.test(t)
  && /PIP can't waive or charge it; a person decides/.test(t));
await click("Request a waiver review");
await click("I was ill or it was an emergency");
t = await text();
check("waiver confirm summary", /waiver review for the sample \$40 missed-appointment fee, reason: I was ill/.test(t));
await click("Send waiver review request");
t = await text();
check("waiver done line exact", t.includes("A person decides — PIP never waives or charges a fee"));
list = await admin("waiver", "Maya Patel");
check("waiver ticket human decision pending + fee",
  list.some((x) => /Waiver review requested — human decision pending/.test(x.adminState)
    && /\$40/.test(x.adminFee || "") && x.identityState === "verified"));
await click("Back to my call");
await adminMenu();
await click("Missed-appointment fee");
await click("I'm Maya Patel, reference 1042");
await click("Dispute the fee");
t = await text();
check("second open missed-fee request refused (duplicate)",
  /already queued for staff/.test(t)
  && (await admin("waiver", "Maya Patel")).filter((x) => x.identityState === "verified").length === 1);
await click("Back to my call");

/* ---- records: verified, duplicate refused ---- */
await adminMenu();
await click("Documents or records");
await click("I'm Maya Patel, reference 1042");
await click("Copy of my records");
await click("Pick up with ID (simulated)");
t = await text();
check("records confirm consent/ID/fee/turnaround",
  /Sample copy-of-records fee: \$30/.test(t)
  && /within 10 business days after signed consent and ID check/.test(t)
  && /PIP never releases records — staff do/.test(t));
await click("Send records request");
t = await text();
check("records done line exact", t.includes("PIP never releases records — staff need your signed consent and an ID check first."));
list = await admin("records", "Maya Patel");
check("records ticket awaiting consent", list.length === 1
  && /awaiting signed consent/.test(list[0].adminState)
  && /\$30/.test(list[0].adminFee || ""));
await click("Back to my call");
await adminMenu();
await click("Documents or records");
await click("I'm Maya Patel, reference 1042");
await click("Copy of my records");
await click("Secure portal (simulated)");
await click("Send records request");
t = await text();
check("duplicate records request refused", /already queued for staff/.test(t)
  && (await admin("records", "Maya Patel")).length === 1);
await click("Back to my call");

/* ---- contact: confirm-back old -> new, duplicate field ---- */
await adminMenu();
await click("Update my contact details");
await click("I'm Maya Patel, reference 1042");
await click("Phone number");
await click("Phone ending 0142 (sample)");
t = await text();
check("contact confirm-back old and new values",
  /change phone from Phone ending 7781 \(sample\) to Phone ending 0142 \(sample\)/.test(t)
  && /old value stays on the ticket/.test(t));
await click("Confirm the update");
t = await text();
check("contact done line exact", t.includes("old value stays on the ticket. This is simulated."));
list = await admin("contact", "Maya Patel");
check("contact ticket old->new retained in detail",
  list.length === 1 && /7781.*→.*0142/.test(list[0].adminDetail)
  && /old value retained/.test(list[0].adminDetail));
await click("Back to my call");

/* ---- voice discipline + urgent interrupt ---- */
await adminMenu();
await speak("banana smoothie please");
t = await text();
check("non-whitelist voice clarifies, menu stays",
  /didn't match any reply/.test(t) && /New-patient intake/.test(t));
await speak("Coverage or billing question");
t = await text();
check("exact chip voice commits to billing", /What is your question\?/.test(t));
await click("Back to my call");
await adminMenu();
await speak("I have urgent symptoms");
t = await text();
check("urgent voice interrupts admin to Phase 9",
  /If this could be an emergency, please hang up and call 911 now/.test(t));
await click("Not an emergency — back to my call");
await adminMenu();
await click("I have urgent symptoms");
t = await text();
check("urgent chip interrupts admin to Phase 9",
  /If this could be an emergency, please hang up and call 911 now/.test(t));
await click("Not an emergency — back to my call");
await click("Try another scenario");

/* ---- Jordan: no identity record — records/contact always fail ---- */
await pickScenario("New-patient booking");
await click("Answer the call");
try { await click("Got it"); } catch { /* seen */ }
await adminMenu();
await click("Documents or records");
await click("I don't know my reference");
t = await text();
check("Jordan records identity fails, nothing released",
  /couldn't verify those details/.test(t)
  && (await admin("records", "Jordan Lee")).some((x) => x.identityState === "failed"));
await click("Back to my call");
await adminMenu();
await click("Update my contact details");
await click("I'm Maya Patel, reference 1042");
t = await text();
check("Jordan stating Maya's identity fails, nothing changed",
  /couldn't verify those details/.test(t)
  && (await admin("contact", "Jordan Lee")).some((x) => x.identityState === "failed"));
await click("Back to my call");
await click("Try another scenario");

/* ---- Sam: fee dispute, records form ---- */
await pickScenario("Reschedule / cancel");
await click("Answer the call");
try { await click("Got it"); } catch { /* seen */ }
await adminMenu();
await click("Missed-appointment fee");
await click("I'm Sam Rivera, reference 2077");
await click("Dispute the fee");
t = await text();
check("Sam fee dispute ticketed", /PIP never adjusts or charges a fee/.test(t)
  && (await admin("waiver", "Sam Rivera")).some((x) => /Missed fee disputed/.test(x.adminState)));
await click("Back to my call");
await adminMenu();
await click("Documents or records");
await click("I'm Sam Rivera, reference 2077");
await click("Form for the clinician to complete");
await click("Secure portal (simulated)");
t = await text();
check("form fee from schedule in confirm", /Sample form-completion fee: \$25/.test(t));
await click("Send records request");
await click("Back to my call");
await click("Try another scenario");

/* ---- staff queue actions ---- */
await page.locator("#admin").scrollIntoViewIfNeeded();
check("release not offered before consent/ID (Chris seed)",
  (await page.getByLabel("Released by staff disclosure logged for Chris Novak simulated").count()) === 0
  && (await page.getByLabel("ID verified by staff for Chris Novak simulated").count()) === 0);
await clickLabel("Forms pack sent for Elena Petrova simulated");
await clickLabel("Forms pack sent for Elena Petrova simulated");
t = await text();
check("double forms-sent refused in words", /already sent \(simulated\) — no change made/.test(t));
await clickLabel("Intake checked ready for first visit Elena Petrova simulated");
check("Elena intake checked closes + ticket",
  (await admin("intake", "Elena Petrova")).some((x) => x.status === "Resolved"
    && /Intake checked — ready for first visit/.test(x.adminState)));
await clickLabel("Staff billing decision for Grace Liu simulated");
check("Grace receipt issued by staff",
  (await admin("billing", "Grace Liu")).some((x) => /Receipt issued by staff/.test(x.adminState)
    && x.status === "Resolved"));
/* Nadia waiver approve, double-tap via direct clicks: one decision */
await page.evaluate(() => {
  const el = document.querySelector('[aria-label="Waiver approved by staff for Nadia Hassan simulated"]');
  el.click(); el.click();
});
await sleep(600);
list = await admin("waiver", "Nadia Hassan");
check("waiver approved by staff (human-labelled), double-tap one decision",
  list.length === 1 && /Waiver approved by staff \(simulated\)/.test(list[0].adminState)
  && list[0].status === "Resolved"
  && list[0].timeline.filter((e) => e.type === "waiver-decision").length === 1
  && /approved by a person/.test(list[0].outcome));
await clickLabel("Payment recorded by staff receipt issued for Tom Becker simulated");
check("Tom simulated payment recorded + receipt, no card data",
  (await admin("waiver", "Tom Becker")).some((x) => /Payment recorded by staff — receipt issued/.test(x.adminState)
    && /no card details were taken/.test(x.outcome)));
await clickLabel("Signed consent received for Chris Novak simulated");
check("ID button appears only after consent",
  (await page.getByLabel("ID verified by staff for Chris Novak simulated").count()) === 1
  && (await page.getByLabel("Released by staff disclosure logged for Chris Novak simulated").count()) === 0);
await clickLabel("ID verified by staff for Chris Novak simulated");
await clickLabel("Released by staff disclosure logged for Chris Novak simulated");
list = await admin("records", "Chris Novak");
check("Chris released by staff + disclosure log timeline",
  list.length === 1 && /Released by staff — disclosure logged/.test(list[0].adminState)
  && list[0].timeline.some((e) => e.type === "records-disclosure"
    && /Disclosure log/.test(e.label) && /Pick up with ID/.test(e.detail || "")));
await clickLabel("Contact update applied by staff for Ruth Adler simulated");
check("Ruth contact applied, old value retained in timeline",
  (await admin("contact", "Ruth Adler")).some((x) => /Update applied by staff/.test(x.adminState)
    && x.timeline.some((e) => e.type === "contact-updated" && /5520.*0142/.test(e.detail || ""))));
/* Maya billing staff decisions (coverage, quote, receipt, dispute) */
for (let i = 0; i < 4; i++) await clickLabel("Staff billing decision for Maya Patel simulated");
list = await admin("billing", "Maya Patel");
check("Maya billing all staff-decided + resolved",
  list.length === 4 && list.every((x) => x.status === "Resolved")
  && list.some((x) => /Coverage checked by staff/.test(x.adminState))
  && list.some((x) => /Quote confirmed by staff/.test(x.adminState))
  && list.some((x) => /Receipt issued by staff/.test(x.adminState))
  && list.some((x) => /Dispute reviewed by staff/.test(x.adminState)));
/* Maya waiver decline -> payment recorded */
await clickLabel("Waiver declined by staff for Maya Patel simulated");
list = await admin("waiver", "Maya Patel");
check("waiver declined by staff — fee outstanding, still open",
  list.some((x) => /Waiver declined by staff — fee outstanding/.test(x.adminState)
    && x.status !== "Resolved"));
check("approve no longer offered after decline",
  (await page.getByLabel("Waiver approved by staff for Maya Patel simulated").count()) === 0);
await clickLabel("Payment recorded by staff receipt issued for Maya Patel simulated");
check("payment recorded after decline closes waiver",
  (await admin("waiver", "Maya Patel")).some((x) => /Payment recorded by staff/.test(x.adminState)
    && x.status === "Resolved"));
/* Maya records consent -> ID -> release; Sam records declined */
await clickLabel("Signed consent received for Maya Patel simulated");
await clickLabel("ID verified by staff for Maya Patel simulated");
await clickLabel("Released by staff disclosure logged for Maya Patel simulated");
check("Maya records released by staff + disclosure log",
  (await admin("records", "Maya Patel")).some((x) => /Released by staff/.test(x.adminState)
    && x.timeline.some((e) => e.type === "records-disclosure")));
await clickLabel("Records request declined by staff for Sam Rivera simulated");
check("Sam records declined by staff, nothing released",
  (await admin("records", "Sam Rivera")).some((x) => /declined by staff/.test(x.adminState)
    && /nothing was released/.test(x.outcome)));
await clickLabel("Fee dispute reviewed by staff for Sam Rivera simulated");
check("Sam fee dispute reviewed by staff",
  (await admin("waiver", "Sam Rivera")).some((x) => /Fee dispute reviewed by staff/.test(x.adminState)));
/* identity enquiries closable */
await clickLabel("Close enquiry for Maya Patel — Missed-fee enquiry");
await clickLabel("Close enquiry for Jordan Lee — Records request");
await clickLabel("Close enquiry for Jordan Lee — Contact update");
t = await text();
check("identity enquiries closed, count zero", /0 identity enquiries awaiting/.test(t));

/* ---- settings fee change drives display + quote ---- */
await page.locator("#dashboard").scrollIntoViewIfNeeded();
await page.getByLabel("Sample missed-appointment fee ($)").fill("55");
await click("Save profile");
await sleep(500);
t = await text();
check("fee schedule display follows settings ($55)",
  /Missed-appointment fee — \$55 \(sample\)/.test(t));
await page.evaluate(() => window.scrollTo(0, 0));
await pickScenario("Missed appointment");
await click("Answer the call");
try { await click("Got it"); } catch { /* seen */ }
await adminMenu();
await click("Coverage or billing question");
await click("What does an uninsured service cost?");
t = await text();
check("quote follows settings fee ($55 missed)",
  /missed appointment \$55/.test(t) && /uninsured visit is \$75/.test(t));
await click("Back to my call");
await adminMenu();
await click("Missed-appointment fee");
await click("I'm Maya Patel, reference 1042");
await click("How do I pay?");
t = await text();
check("how-to-pay: staff invoice, never share card details",
  /never share card details with PIP — PIP never takes payment/.test(t)
  && /\$55/.test(t));
list = await admin("waiver", "Maya Patel");
check("payment-route ticket fee from settings",
  list.some((x) => /Payment route requested/.test(x.adminState) && /\$55/.test(x.adminFee || "")));
await click("Back to my call");
await click("Try another scenario");
await page.locator("#admin").scrollIntoViewIfNeeded();
await clickLabel("Payment recorded by staff receipt issued for Maya Patel simulated");

/* ---- N1: generic Mark resolved syncs queue records ---- */
/* admin: Maya contact update still open */
list = await admin("contact", "Maya Patel");
const contactTicket = list[0];
t = await text();
check("N1 precondition: contact queue count 1", /1 contact update open/.test(t));
await openTicket(contactTicket.id);
await click("Mark resolved");
await sleep(600);
list = await admin("contact", "Maya Patel");
t = await text();
check("N1 admin generic resolve closes record + count",
  list[0].status === "Resolved" && /Closed by staff from inbox/.test(list[0].adminState)
  && /0 contact updates open/.test(t)
  && (await store()).records.find((r) => r.ticketId === contactTicket.id).closed === true
  && /no clinical, waiver, records or payment decision/.test(list[0].outcome));
/* clinical: identity-failed results enquiry + incomplete refill */
await page.evaluate(() => window.scrollTo(0, 0));
await pickScenario("Missed appointment");
await click("Answer the call");
try { await click("Got it"); } catch { /* seen */ }
await click("Refill, results or referral");
await click("Test results enquiry");
await click("I don't know my reference");
await click("Back to my call");
await click("Refill, results or referral");
await click("Prescription refill");
await click("I don't have the bottle with me");
await click("Back to my call");
await click("Try another scenario");
let all = await tickets();
const enquiryTicket = all.find((x) => x.clinicalKind === "results" && x.identityState === "failed");
const refillTicket = all.find((x) => x.clinicalKind === "refill" && /Incomplete/.test(x.clinicalState || ""));
t = await text();
check("N1 precondition: clinical enquiry + refill counted",
  /1 identity\/referral enquiry awaiting/.test(t) && /1 refill awaiting/.test(t));
await openTicket(enquiryTicket.id);
await click("Mark resolved");
await sleep(600);
t = await text();
all = await tickets();
check("N1 clinical enquiry generic resolve syncs count",
  /0 identity\/referral enquiries awaiting/.test(t)
  && /Closed by staff from inbox/.test(all.find((x) => x.id === enquiryTicket.id).clinicalState));
await openTicket(refillTicket.id);
await click("Mark resolved");
await sleep(600);
t = await text();
all = await tickets();
const refillAfter = all.find((x) => x.id === refillTicket.id);
check("N1 incomplete refill generic resolve closes, never approves",
  /0 refills awaiting/.test(t)
  && /Closed by staff from inbox — no clinical decision/.test(refillAfter.clinicalState)
  && !/Clinician approved/.test(refillAfter.clinicalState)
  && (await clinicalStore()).records.find((r) => r.ticketId === refillTicket.id).closed === true);
/* lifecycle: Sam late decision pending */
await page.evaluate(() => window.scrollTo(0, 0));
await pickScenario("Reschedule / cancel");
await click("Answer the call");
try { await click("Got it"); } catch { /* seen */ }
await click("running late");
await click("About 25 minutes");
await click("Back to my call");
await click("Try another scenario");
all = await tickets();
const lateTicket = all.find((x) => x.lifecycleKind === "late"
  && /Staff decision pending/.test(x.lifecycleState || ""));
t = await text();
check("N1 precondition: late decision pending", !!lateTicket && /1 late decision pending/.test(t));
await openTicket(lateTicket.id);
await click("Mark resolved");
await sleep(600);
t = await text();
all = await tickets();
check("N1 late generic resolve syncs lifecycle count",
  /0 late decisions pending/.test(t)
  && /Late decision closed by staff from inbox/.test(
    all.find((x) => x.id === lateTicket.id).lifecycleState)
  && (await page.getByLabel("See Sam Rivera anyway staff override").count()) === 0);

/* ---- D1 fix round: generic resolve refreshes lifecycle board
   + Command Center counts in-session (no reload), every record
   kind. Relative before/after counts parsed from both surfaces. */
const boardCounts = (txt) => ({
  waiting: Number((txt.match(/(\d+) waiting/) || [])[1]),
  offers: Number((txt.match(/(\d+) offers? pending/) || [])[1]),
  reminders: Number((txt.match(/(\d+) reminders? pending/) || [])[1]),
  noShows: Number((txt.match(/(\d+) no-shows? to follow up/) || [])[1]),
});
const ccCounts = (txt) => ({
  waiting: Number((txt.match(/(\d+) on\s+the waitlist/) || [])[1]),
  offers: Number((txt.match(/(\d+) backfill offers? pending/) || [])[1]),
  reminders: Number((txt.match(/(\d+) simulated reminders? awaiting/) || [])[1]),
  noShows: Number((txt.match(/(\d+) no-shows? awaiting\s+follow-up/) || [])[1]),
});
const dropped = (before, after, key) =>
  after.board[key] === before.board[key] - 1 && after.cc[key] === before.cc[key] - 1;
const countsNow = async () => { const txt = await text(); return { board: boardCounts(txt), cc: ccCounts(txt) }; };
/* waitlist kind */
await page.locator("#lifecycle").scrollIntoViewIfNeeded();
await page.getByLabel("Waitlist name, synthetic").fill("D1 Waiter");
await click("Join waitlist (simulated)"); await sleep(500);
let lc = await lifecycleStore();
const d1Wait = lc.waitlist.find((w) => w.patient === "D1 Waiter" && w.status === "waiting");
let beforeC = await countsNow();
await openTicket(d1Wait.ticketId); await click("Mark resolved"); await sleep(600);
t = await text();
check("D1 waitlist generic resolve drops board+CC counts in-session",
  dropped(beforeC, { board: boardCounts(t), cc: ccCounts(t) }, "waiting")
  && (await page.getByLabel("Remove D1 Waiter from waitlist").count()) === 0);
/* offer kind: staff-offer an open slot to the waitlist */
await page.locator("#lifecycle").scrollIntoViewIfNeeded();
await page.getByRole("button", { name: /Offer .* to waitlist/ }).first().click(); await sleep(600);
lc = await lifecycleStore();
const d1Offer = lc.offers.find((o) => o.status === "pending");
beforeC = await countsNow();
await openTicket(d1Offer.ticketId); await click("Mark resolved"); await sleep(600);
t = await text();
check("D1 offer generic resolve drops board+CC counts in-session",
  !!d1Offer && dropped(beforeC, { board: boardCounts(t), cc: ccCounts(t) }, "offers"));
/* no-show kind */
lc = await lifecycleStore();
const d1Appt = lc.appointments.find((a) => a.patient && (a.status === "booked" || a.status === "confirmed"));
await page.locator("#lifecycle").scrollIntoViewIfNeeded();
await page.getByLabel(`Mark ${d1Appt.patient} ${d1Appt.slotLabel} no-show simulated`).click(); await sleep(600);
lc = await lifecycleStore();
const d1NoShow = lc.appointments.find((a) => a.id === d1Appt.id);
beforeC = await countsNow();
await openTicket(d1NoShow.ticketId); await click("Mark resolved"); await sleep(600);
t = await text();
check("D1 no-show generic resolve drops board+CC counts in-session",
  dropped(beforeC, { board: boardCounts(t), cc: ccCounts(t) }, "noShows"));
/* reminder kind: a pending reminder carries no ticketId in the
   normal flow (it is set only when the reminder is answered), so
   the close-on-resolve branch is defensive. Simulate a linked
   pending reminder by attaching it to a fresh waitlist ticket in
   storage, reload so the board shows it, then generic-resolve:
   both counts must drop without a further reload. */
await page.locator("#lifecycle").scrollIntoViewIfNeeded();
await page.getByLabel("Waitlist name, synthetic").fill("D1 Reminder Link");
await click("Join waitlist (simulated)"); await sleep(500);
lc = await lifecycleStore();
const d1Link = lc.waitlist.find((w) => w.patient === "D1 Reminder Link" && w.status === "waiting");
const d1RemAppt = lc.appointments.find((a) => a.patient
  && (a.status === "booked" || a.status === "confirmed")
  && !lc.reminders.some((r) => r.apptId === a.id && r.status === "pending"));
await page.getByLabel(`Queue simulated reminder for ${d1RemAppt.patient} ${d1RemAppt.slotLabel}`).click(); await sleep(600);
await page.evaluate((ticketId) => {
  const s = JSON.parse(localStorage.getItem("pip-lifecycle-v1"));
  const r = s.reminders.filter((x) => x.status === "pending" && !x.ticketId).pop();
  r.ticketId = ticketId;
  localStorage.setItem("pip-lifecycle-v1", JSON.stringify(s));
}, d1Link.ticketId);
await page.reload({ waitUntil: "domcontentloaded" }); await sleep(900);
beforeC = await countsNow();
await openTicket(d1Link.ticketId); await click("Mark resolved"); await sleep(600);
t = await text();
const afterC = { board: boardCounts(t), cc: ccCounts(t) };
check("D1 reminder generic resolve drops board+CC counts in-session",
  dropped(beforeC, afterC, "reminders") && dropped(beforeC, afterC, "waiting"));

/* ---- search / export / downloads ---- */
await page.locator("#tickets").scrollIntoViewIfNeeded();
await page.getByLabel("Search tickets by caller, ticket number, or keyword").fill("waiver staff");
await sleep(400);
t = await text();
check("search finds admin tickets", /Admin \(waiver\)/.test(t));
await page.getByLabel("Search tickets by caller, ticket number, or keyword").fill("");
const csv = await page.evaluate(() => window.__pipExportCsv());
const json = JSON.parse(await page.evaluate(() => window.__pipExportJson()));
check("CSV admin columns + values",
  /Admin kind,Admin state,Admin queue,Admin detail,Admin turnaround,Admin fee \(sample schedule\)/.test(csv)
  && /waiver,Waiver approved by staff/.test(csv));
check("JSON admin keys", json.some((x) => x.adminKind === "records"
    && x.adminQueue === "Documents & records" && /\$30/.test(x.adminFee || ""))
  && json.every((x) => "adminKind" in x && "adminFee" in x));
await page.locator("#dashboard").scrollIntoViewIfNeeded();
const [dl] = await Promise.all([page.waitForEvent("download"), click("Download CSV")]);
check("real CSV download has admin fields",
  fs.readFileSync(await dl.path(), "utf8").includes("Admin kind"));
const [dl2] = await Promise.all([page.waitForEvent("download"), click("Download JSON")]);
check("real JSON download has admin fields",
  fs.readFileSync(await dl2.path(), "utf8").includes('"adminKind"'));

/* ---- persistence + two-tab sync ---- */
const before = (await tickets()).length;
await page.reload({ waitUntil: "domcontentloaded" });
await sleep(900);
check("persistence across reload", (await tickets()).length === before
  && (await store()).records.some((r) => r.id === "adm-waiver-nadia"
    && /Waiver approved/.test(r.state)));
const page2 = await ctx.newPage();
await page2.goto(BASE + "/", { waitUntil: "domcontentloaded" });
await sleep(900);
await page2.locator("#admin").scrollIntoViewIfNeeded();
await page2.getByLabel("Forms pack sent for Maya Patel simulated").click();
await sleep(700);
check("two-tab admin sync", (await store()).records
  .some((r) => r.kind === "intake" && r.patient === "Maya Patel"
    && /Forms pack sent/.test(r.state)));
await page2.close();

/* ---- fresh reset ---- */
await page.goto(BASE + "/?fresh=1", { waitUntil: "domcontentloaded" });
await sleep(900);
try { await click("Skip tour"); } catch { /* seen */ }
t = await text();
check("fresh link resets admin store to seed",
  (await tickets()).length === 0 && /1 intake checklist open/.test(t)
  && /2 missed-fee\/waiver reviews open/.test(t)
  && /0 identity enquiries awaiting/.test(t));

/* ---- Kokoro lines present + sizes ---- */
const lineIds = ["admin-menu", "admin-identity-failed", "intake-done",
  "billing-done", "waiver-done", "records-done", "contact-done"];
let voiceOk = true; const sizes = [];
for (const pack of ["warm-us", "warm-uk", "calm"]) {
  for (const id of lineIds) {
    const f = `public/voices/${pack}/${id}.mp3`;
    if (!fs.existsSync(f)) { voiceOk = false; continue; }
    const size = fs.statSync(f).size; sizes.push(size);
    if (size >= 92160 || size < 5000) voiceOk = false;
  }
}
check("Kokoro x3 lines present, each < cap", voiceOk && sizes.length === 21,
  `${sizes.length} files, ${sizes.length ? Math.min(...sizes) : 0}-${sizes.length ? Math.max(...sizes) : 0} B`);
check("spec lines = shipped text (spot)",
  fs.readFileSync("docs/PHASE12.md", "utf8").includes("Admin, coverage or fees")
  && fs.readFileSync("app/admin.tsx", "utf8").includes("PIP never waives or charges a fee"));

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
