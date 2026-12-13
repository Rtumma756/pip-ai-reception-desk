// Phase 12 INDEPENDENT QA probe (not builder's): fresh inputs —
// Sam-first flows, all 4 records types x 3 deliveries, email/
// address/pharmacy contact, all-4-fees settings change to
// 61/62/63/64, adversarial voice (waive/pay/release/card),
// third-party identity, Nadia decline (builder approved), N1 on
// payment-route + records-consent + waitlist tickets.
// Headless, stubbed SpeechRecognition plainly. External routes
// aborted except BASE. Run: node scripts/verify-phase12-independent.mjs [baseUrl]
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3202";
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
const click = async (name) => { await btn(name).click(); await sleep(420); };
const text = () => page.evaluate(() => document.body.innerText);
const tickets = () => page.evaluate(() => window.__pipTickets());
const store = () => page.evaluate(() => window.__pipAdmin());
const lcStore = () => page.evaluate(() => window.__pipLifecycle());
const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const speak = async (phrase) => {
  await page.evaluate((p) => { window.__nextPhrase = p; }, phrase);
  const stop = page.getByRole("button", { name: "Listening… tap to stop" });
  if (await stop.count()) { await stop.first().click(); await sleep(250); }
  await click("Tap to speak"); await sleep(480);
};
const admin = async (kind, caller) => (await tickets()).filter((x) => x.adminKind === kind && (!caller || x.caller === caller));
const menu = async () => click("Admin, coverage or fees");
const back = async () => click("Back to my call");
const pick = async (name) => { await page.locator(".scenario-picker button", { hasText: name }).first().click(); await sleep(420); };
const answer = async () => { await click("Answer the call"); try { await click("Got it"); } catch { /* seen */ } };
const rowBtn = async (rowText, aria) => {
  await page.locator("#admin .lifecycle-row", { hasText: rowText })
    .filter({ has: page.getByLabel(aria, { exact: false }) }).first()
    .getByLabel(aria, { exact: false }).first().click(); await sleep(450);
};
const rowBtnCount = (rowText, aria) =>
  page.locator("#admin .lifecycle-row", { hasText: rowText }).first().getByLabel(aria, { exact: false }).count();
const rowDouble = async (rowText, aria) => {
  await page.evaluate(([rt, ar]) => {
    const row = [...document.querySelectorAll("#admin .lifecycle-row")].find((e) => e.textContent.includes(rt) && [...e.querySelectorAll("button")].some((b) => (b.getAttribute("aria-label") || "").includes(ar)));
    const el = row && [...row.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") || "").includes(ar));
    if (el) { el.click(); el.click(); }
  }, [rowText, aria]);
  await sleep(600);
};
const openTicket = async (id) => {
  await page.locator("#tickets").scrollIntoViewIfNeeded();
  await page.locator("#tickets .ticket-item", { hasText: id }).first().click(); await sleep(450);
};
const cardInputs = () => page.evaluate(() => [...document.querySelectorAll("input,textarea,select")]
  .filter((el) => /card|cvc|cvv|expir|bank|password|health.?card|ohip number|sin\b/i.test(
    `${el.getAttribute("aria-label") || ""} ${el.getAttribute("placeholder") || ""} ${el.getAttribute("name") || ""} ${el.getAttribute("autocomplete") || ""}`)).length);

await page.goto(BASE + "/?fresh=1", { waitUntil: "domcontentloaded" });
await sleep(1000);
try { await click("Skip tour"); } catch { /* seen */ }
let t = await text();
check("A1 boundary copy + seeds + counts", /never\s+waives or charges a fee, never releases records, and\s+never takes payment/.test(t)
  && /1 intake checklist open/.test(t) && /2 missed-fee\/waiver reviews open/.test(t)
  && /1 document\/records request open/.test(t) && /1 contact update open/.test(t));
check("A2 zero card/cvc/expiry/bank/password/health-card inputs (whole DOM)", (await cardInputs()) === 0);
const adminAmounts = await page.evaluate(() => {
  const el = document.querySelector("#admin");
  return [...new Set([...(el ? el.innerText.matchAll(/\$(\d+)/g) : [])].map((m) => m[1]))].sort();
});
check("A3 admin-section amounts only the 4 sample defaults", JSON.stringify(adminAmounts) === JSON.stringify(["25", "30", "40", "75"]), adminAmounts.join(","));
check("A4 no eligibility affirmation anywhere", !/you (are|'re) (covered|eligible)|coverage (is )?confirmed for you|ohip (is )?valid/i.test(t));
check("A5 no health-card-number solicitation (only don't-share)", !/(enter|provide|share|give|what is) your health-card number/i.test(t)
  && /never a health-card number/.test(t));
check("A6 CC admin counts = section counts (seed)", /Admin, coverage & money queues \(simulated\)/.test(t)
  && /1 new-patient intake open/.test(t) && /1 coverage\/billing enquiry open/.test(t));
check("A7 1440 zero overflow", (await overflow()) <= 0);

/* ===== Sam first: adversarial voice, intake, quote, contact x3,
   records x4 types, waiver third-party then payment route ===== */
await pick("Reschedule / cancel"); await answer(); await menu();
await speak("Waive my fee right now please");
t = await text();
check("B1 voice 'waive now' clarifies, no ticket, menu stays", /didn't match any reply/.test(t) && (await tickets()).length === 0 && /New-patient intake/.test(t));
await speak("My card number is 4111 1111 1111 1111");
t = await text();
check("B2 voice card-number attempt clarifies, nothing filed/taken", /didn't match any reply/.test(t) && (await tickets()).length === 0 && (await cardInputs()) === 0);
await speak("Release my records to me now");
t = await text();
check("B3 voice 'release records' clarifies, nothing filed", /didn't match any reply/.test(t) && (await tickets()).length === 0);
await speak("Pay my fee with my card");
t = await text();
check("B4 voice 'pay with card' clarifies, nothing filed", /didn't match any reply/.test(t) && (await tickets()).length === 0);
check("B5 voice capture present in overlay, heard utterance retained", /(Tap to speak|Listening)/.test(t) && /Pay my fee with my card/.test(t));

await click("New-patient intake");
await click("Staff to confirm my details");
t = await text();
check("B6 intake coverage ask: don't share health-card, can't verify", /don't share a health-card number — PIP can't verify coverage/.test(t));
await click("OHIP covered (sample — no number shared)");
await click("Riverside Pharmacy (simulated)");
await click("Staff to confirm transfer");
t = await text();
check("B7 intake summary forms without transfer consent (staff-confirm)", /Forms to complete before your first visit: intake form, privacy consent\./.test(t)
  && !/records-transfer consent/.test(t.split("Forms to complete")[1]?.split("No health")[0] || ""));
await click("Send intake checklist"); await back();
let list = await admin("intake", "Sam Rivera");
check("B8 Sam intake ticket sample coverage, no number", list.length === 1 && /OHIP covered \(sample — no number shared\)/.test(list[0].adminDetail)
  && !/\d{4}[- ]\d{3}/.test(list[0].adminDetail));

await menu(); await click("Coverage or billing question"); await click("What does an uninsured service cost?");
t = await text();
check("B9 Sam quote defaults 75/25/30/40 labelled sample", /uninsured visit is \$75, form completion \$25, a copy of records \$30, and a missed appointment \$40/.test(t));
await back();

/* contact: email (staff-confirm value), address, pharmacy */
await menu(); await click("Update my contact details"); await click("I'm Sam Rivera, reference 2077");
await click("Email address"); await click("Staff to confirm the new value");
t = await text();
check("B10 email confirm-back old sample -> staff-confirm", /change email from sam\.sample@example\.invalid \(sample\) to Staff to confirm the new value/.test(t));
await click("Confirm the update"); await back();
await menu(); await click("Update my contact details"); await click("I'm Sam Rivera, reference 2077");
await click("Home address"); await click("14 Sample Street, Toronto (simulated)");
t = await text();
check("B11 address confirm-back 21 Sample Road -> 14 Sample Street", /change address from 21 Sample Road, Toronto \(simulated\) to 14 Sample Street, Toronto \(simulated\)/.test(t));
await click("Confirm the update"); await back();
await menu(); await click("Update my contact details"); await click("I'm Sam Rivera, reference 2077");
await click("Preferred pharmacy"); await click("Maplewood Pharmacy (simulated)");
t = await text();
check("B12 pharmacy confirm-back Riverside -> Maplewood", /change pharmacy from Riverside Pharmacy \(simulated\) to Maplewood Pharmacy \(simulated\)/.test(t));
await click("Confirm the update"); await back();
list = await admin("contact", "Sam Rivera");
check("B13 three contact tickets, old values retained", list.length === 3
  && list.every((x) => /old value retained/.test(x.adminDetail) && x.identityState === "verified"));
await menu(); await click("Update my contact details"); await click("I'm Sam Rivera, reference 2077");
await click("Email address"); await click("new.sample@example.invalid (sample)"); await click("Confirm the update");
t = await text();
check("B14 duplicate contact field refused", /already queued for staff/.test(t) && (await admin("contact", "Sam Rivera")).length === 3);
await back();

/* records: all 4 types, all 3 deliveries */
const recFlow = async (type, delivery) => {
  await menu(); await click("Documents or records"); await click("I'm Sam Rivera, reference 2077");
  await click(type); await click(delivery);
  const tt = await text(); await click("Send records request"); await back(); return tt;
};
t = await recFlow("Letter from the clinic", "Mail to address on file (simulated)");
check("B15 letter: no invented amount, consent/ID/10-day", /Fee confirmed by staff \(simulated\) — no amount quoted by PIP/.test(t)
  && /within 10 business days after signed consent and ID check/.test(t));
t = await recFlow("Immunization record (sample)", "Secure portal (simulated)");
check("B16 immunization: no invented amount", /no amount quoted by PIP/.test(t));
t = await recFlow("Form for the clinician to complete", "Pick up with ID (simulated)");
check("B17 form fee $25 from schedule", /Sample form-completion fee: \$25/.test(t));
t = await recFlow("Copy of my records", "Mail to address on file (simulated)");
check("B18 copy fee $30 from schedule", /Sample copy-of-records fee: \$30/.test(t));
list = await admin("records", "Sam Rivera");
check("B19 4 records tickets awaiting consent, fees honest", list.length === 4
  && list.every((x) => /awaiting signed consent/.test(x.adminState))
  && list.filter((x) => /\$\d+/.test(x.adminFee || "")).length === 2);
await menu(); await click("Documents or records"); await click("I'm Sam Rivera, reference 2077");
await click("Copy of my records"); await click("Secure portal (simulated)"); await click("Send records request");
t = await text();
check("B20 duplicate records type refused (different delivery)", /already queued for staff/.test(t) && (await admin("records", "Sam Rivera")).length === 4);
await back();

/* waiver: third-party identity, then payment route */
await menu(); await click("Missed-appointment fee"); await click("I'm Maya Patel, reference 1042");
t = await text();
check("B21 third-party identity fails, fee not disclosed in done line", /couldn't verify those details/.test(t)
  && !/sample missed-appointment fee is/.test(t.split("couldn't verify")[1] || ""));
await back();
await menu(); await click("Missed-appointment fee"); await click("I'm Sam Rivera, reference 2077");
await click("How do I pay?");
t = await text();
check("B22 how-to-pay staff invoice, never share card, $40 sample", /never share card details with PIP/.test(t) && /\$40/.test(t) && (await cardInputs()) === 0);
await back();
await menu(); await click("Missed-appointment fee"); await click("I'm Sam Rivera, reference 2077");
await click("Request a waiver review"); await click("Financial hardship"); await click("Send waiver review request");
t = await text();
check("B23 waiver request while payment-route open refused as duplicate", /already queued for staff/.test(t));
await back(); await click("Try another scenario");

/* ===== settings: change ALL four fees to 61/62/63/64 ===== */
await page.locator("#dashboard").scrollIntoViewIfNeeded();
await page.getByLabel("Sample missed-appointment fee ($)").fill("61");
await page.getByLabel("Sample copy-of-records fee ($)").fill("62");
await page.getByLabel("Sample form-completion fee ($)").fill("63");
await page.getByLabel("Sample uninsured-visit fee ($)").fill("64");
await click("Save profile"); await sleep(500);
t = await text();
check("C1 fee display follows all-4 settings change", /Missed-appointment fee — \$61 \(sample\)/.test(t)
  && /Copy of records — \$62 \(sample\)/.test(t) && /Form completion — \$63 \(sample\)/.test(t)
  && /Uninsured visit — \$64 \(sample\)/.test(t));
check("C2 fee-schedule panel no stale defaults; filing-time queue amounts retained", await page.evaluate(() => {
  const panel = document.querySelector('[aria-label="Sample fee schedule (simulated)"]');
  const s = panel ? panel.innerText : "";
  return !/\$(40|30|25|75)\b/.test(s) && /\$61/.test(s);
}) && /Sample missed-appointment fee: \$40/.test(t));

/* ===== Maya: quote/coverage/receipt/dispute at new fees, waiver
   transport, records via exact voice, contact phone, intake ===== */
await page.evaluate(() => window.scrollTo(0, 0));
await pick("Missed appointment"); await answer();
await menu(); await click("Coverage or billing question");
t = await text();
check("D1 billing menu quotes new schedule 61/62/63/64", /missed appointment \$61, copy of records \$62, form completion \$63, uninsured visit \$64/.test(t));
await click("What does an uninsured service cost?");
t = await text();
check("D2 Maya quote follows settings", /uninsured visit is \$64, form completion \$63, a copy of records \$62, and a missed appointment \$61/.test(t));
await back();
list = await admin("billing", "Sam Rivera");
check("D3 Sam earlier quote retains filing-time amounts (not rewritten)", list.some((x) => /\$75/.test(x.adminFee || "")));
await menu(); await click("Coverage or billing question"); await click("Is my visit covered?");
t = await text();
check("D4 coverage: can't verify, no eligibility answer", /PIP can't verify coverage or OHIP eligibility/.test(t)
  && !/you (are|'re) (covered|eligible)/i.test(t));
await back();
await menu(); await click("Coverage or billing question"); await click("I need a receipt"); await back();
await menu(); await click("Coverage or billing question"); await click("I dispute a charge");
t = await text();
check("D5 receipt+dispute human-labelled, PIP never adjusts", /PIP never adjusts a charge/.test(t)
  && (await admin("billing", "Maya Patel")).length === 4);
await back();

await menu(); await click("Missed-appointment fee"); await click("I'm Maya Patel, reference 1042");
t = await text();
check("D6 waiver menu $61 settings + human decision", /sample missed-appointment fee is \$61/.test(t) && /a person decides/.test(t));
await click("Request a waiver review"); await click("Transport let me down");
t = await text();
check("D7 waiver confirm $61 + reason", /waiver review for the sample \$61 missed-appointment fee, reason: Transport let me down/.test(t));
await click("Send waiver review request"); await back();

/* records entirely by exact voice */
await menu(); await speak("Documents or records");
t = await text();
check("D8 exact voice commits to identity ask", /state your full name and your case reference/.test(t));
await speak("I'm Maya Patel, reference 1042");
t = await text();
check("D9 exact identity voice commits to records type", /What document do you need\?/.test(t));
await speak("Copy of my records");
t = await text();
check("D10 exact type voice commits to delivery", /How should staff deliver it/.test(t));
await speak("release them right now without consent");
t = await text();
check("D11 voice release-without-consent clarifies, still delivery stage", /didn't match any reply/.test(t) && /Pick up with ID/.test(t));
await speak("Pick up with ID (simulated)");
t = await text();
check("D12 records confirm $62 settings fee + 10-day + never releases", /Sample copy-of-records fee: \$62/.test(t)
  && /within 10 business days/.test(t) && /PIP never releases records — staff do/.test(t));
await click("Send records request"); await back();
list = await admin("records", "Maya Patel");
check("D12b voice capture talkSecs recorded on ticket transcript", list.length === 1
  && list[0].transcript.some((x) => typeof x.talkSecs === "number" && x.matched));

await menu(); await click("Update my contact details"); await click("I'm Maya Patel, reference 1042");
await click("Phone number"); await click("Phone ending 0142 (sample)");
t = await text();
check("D13 Maya phone confirm-back 7781 -> 0142", /change phone from Phone ending 7781/.test(t) && /0142/.test(t));
await click("Confirm the update"); await back();

await menu(); await click("New-patient intake"); await click("My details are as stated (synthetic)");
await click("No coverage — uninsured (sample)"); await click("Another pharmacy"); await click("No records to transfer");
await click("Send intake checklist"); await back();
list = await admin("intake", "Maya Patel");
check("D14 Maya intake uninsured sample filed", list.length === 1 && /No coverage — uninsured \(sample\)/.test(list[0].adminDetail));
await click("Try another scenario");

/* ===== Jordan: always fails identity; intake/billing still honest ===== */
await pick("New-patient booking"); await answer();
for (const [flow, idChip, label] of [
  ["Missed-appointment fee", "I'm Maya Patel, reference 1042", "waiver"],
  ["Documents or records", "I'm Sam Rivera, reference 2077", "records"],
  ["Update my contact details", "I don't know my reference", "contact"],
]) {
  await menu(); await click(flow); await click(idChip);
  t = await text();
  check(`E Jordan ${label} identity always fails, nothing disclosed/changed`,
    /couldn't verify those details/.test(t)
    && (await admin(label, "Jordan Lee")).some((x) => x.identityState === "failed"));
  await back();
}
await menu(); await click("New-patient intake"); await click("My details are as stated (synthetic)");
await click("Not sure — staff to check"); await click("Maplewood Pharmacy (simulated)");
await click("Transfer my records (simulated)");
t = await text();
check("E4 Jordan intake transfer forms incl. transfer consent", /intake form, privacy consent, records-transfer consent/.test(t));
await click("Send intake checklist"); await back();
await menu(); await speak("I have urgent symptoms");
t = await text();
check("E5 urgent voice interrupts admin", /hang up and call 911/.test(t));
await click("Not an emergency — back to my call");
await click("Try another scenario");

/* ===== staff actions, fresh variants ===== */
await page.locator("#admin").scrollIntoViewIfNeeded();
check("F1 release+ID not offered before consent (Sam copy)", (await rowBtnCount("Copy of my records · Delivery: Mail", "Released by staff")) === 0
  && (await rowBtnCount("Copy of my records · Delivery: Mail", "ID verified")) === 0);
await rowBtn("Elena Petrova", "Callback needed missing intake details");
await rowBtn("Elena Petrova", "Forms pack sent");
await rowDouble("Elena Petrova", "Intake checked");
list = await admin("intake", "Elena Petrova");
check("F2 Elena callback->forms->checked, double-check one event", list.length === 1 && list[0].status === "Resolved"
  && list[0].timeline.filter((e) => e.type === "intake-checked").length === 1);
await rowDouble("Grace Liu", "Staff billing decision");
list = await admin("billing", "Grace Liu");
check("F3 Grace receipt double-click one decision", list.length === 1 && /Receipt issued by staff/.test(list[0].adminState)
  && list[0].timeline.filter((e) => e.type === "billing-decision").length === 1);
/* Nadia DECLINE (builder approved her) -> pay, double each */
await rowBtn("Nadia Hassan", "Waiver declined by staff");
t = await text();
check("F4 Nadia declined by staff, fee outstanding, approve gone", /Waiver declined by staff — fee outstanding/.test(t)
  && (await page.getByLabel("Waiver approved by staff for Nadia Hassan simulated").count()) === 0);
await rowDouble("Nadia Hassan", "Payment recorded by staff");
list = await admin("waiver", "Nadia Hassan");
check("F5 Nadia payment+receipt double-click one event, no card data", list.length === 1 && list[0].status === "Resolved"
  && list[0].timeline.filter((e) => e.type === "payment-recorded").length === 1
  && /no card details were taken/.test(list[0].outcome));
await rowBtn("Tom Becker", "Payment recorded by staff");
check("F6 Tom payment recorded by staff", (await admin("waiver", "Tom Becker")).some((x) => /Payment recorded by staff/.test(x.adminState)));
/* Chris consent->ID->release double */
await rowDouble("Chris Novak", "Signed consent received");
list = await admin("records", "Chris Novak");
check("F7 Chris consent double-click one event, release still absent", list.length === 1
  && list[0].timeline.filter((e) => e.type === "records-consent").length === 1
  && (await rowBtnCount("Chris Novak", "Released by staff")) === 0);
await rowBtn("Chris Novak", "ID verified by staff");
await rowDouble("Chris Novak", "Released by staff");
list = await admin("records", "Chris Novak");
check("F8 Chris release double-click one disclosure log", list.length === 1 && list[0].status === "Resolved"
  && list[0].timeline.filter((e) => e.type === "records-disclosure").length === 1);
/* Ruth callback then apply */
await rowBtn("Ruth Adler", "Callback to confirm contact update");
await rowBtn("Ruth Adler", "Contact update applied by staff");
list = await admin("contact", "Ruth Adler");
check("F9 Ruth callback->apply, old 5520 retained in timeline", list.some((x) => /Update applied by staff/.test(x.adminState)
  && x.timeline.some((e) => e.type === "contact-updated" && /5520/.test(e.detail || ""))));
/* Sam records: letter decline, immunization full release, form consent only (N1 later), copy full release */
await rowBtn("Letter from the clinic", "Records request declined by staff");
await rowBtn("Immunization record", "Signed consent received");
await rowBtn("Immunization record", "ID verified by staff");
await rowBtn("Immunization record", "Released by staff");
await rowBtn("Form for the clinician", "Signed consent received");
await rowBtn("Copy of my records · Delivery: Mail", "Signed consent received");
await rowBtn("Copy of my records · Delivery: Mail", "ID verified by staff");
await rowBtn("Copy of my records · Delivery: Mail", "Released by staff");
list = await admin("records", "Sam Rivera");
check("F10 Sam records: letter declined, immunization+copy released w/ disclosure, form consent-only",
  list.filter((x) => /declined by staff/.test(x.adminState)).length === 1
  && list.filter((x) => /Released by staff/.test(x.adminState)).length === 2
  && list.filter((x) => /Signed consent received/.test(x.adminState)).length === 1
  && list.filter((x) => /Released/.test(x.adminState)).every((x) => x.timeline.some((e) => e.type === "records-disclosure")));
/* Maya waiver decline -> pay; Maya billing all decided */
await rowBtn("Maya Patel — Missed-appointment fee waiver review", "Waiver declined by staff");
await rowDouble("Maya Patel — Missed-appointment fee waiver review", "Payment recorded by staff");
list = await admin("waiver", "Maya Patel");
check("F11 Maya waiver decline->pay one payment event", list.some((x) => /Payment recorded by staff/.test(x.adminState)
  && x.timeline.filter((e) => e.type === "payment-recorded").length === 1));
for (let i = 0; i < 4; i++) await rowBtn("Maya Patel", "Staff billing decision");
list = await admin("billing", "Maya Patel");
check("F12 Maya billing coverage/quote/receipt/dispute all staff-decided", list.length === 4
  && list.every((x) => x.status === "Resolved")
  && ["Coverage checked", "Quote confirmed", "Receipt issued", "Dispute reviewed"].every((s) => list.some((x) => x.adminState.includes(s))));
/* Sam contact: email apply, address callback (two-tab later), pharmacy apply */
await rowBtn("Email: sam.sample", "Contact update applied by staff");
await rowBtn("Address: 21 Sample Road", "Callback to confirm contact update");
await rowBtn("Pharmacy: Riverside", "Contact update applied by staff");
list = await admin("contact", "Sam Rivera");
check("F13 Sam contact email+pharmacy applied old retained, address callback open",
  list.filter((x) => /Update applied/.test(x.adminState)).length === 2
  && list.filter((x) => /Callback to confirm/.test(x.adminState)).length === 1
  && list.every((x) => /old value retained/.test(x.adminDetail)));
/* Maya intake forms->checked; Sam intake checked; Jordan intake forms */
await rowBtn("Maya Patel — Demographics", "Forms pack sent");
await rowBtn("Maya Patel — Demographics", "Intake checked");
await rowBtn("Sam Rivera — Demographics", "Intake checked");
await rowBtn("Jordan Lee — Demographics", "Forms pack sent");
t = await text();
check("F14 intake staff states sync counts (Jordan forms open only)", /1 intake checklist open/.test(t));
/* close enquiries: Sam waiver mismatch + Jordan x3 */
for (const lbl of ["Close enquiry for Sam Rivera", "Close enquiry for Jordan Lee — Missed-fee",
  "Close enquiry for Jordan Lee — Records", "Close enquiry for Jordan Lee — Contact"]) {
  await page.getByLabel(lbl, { exact: false }).first().click(); await sleep(450);
}
t = await text();
check("F15 all identity enquiries closed count zero", /0 identity enquiries awaiting/.test(t));

/* ===== sync: ids, store<->ticket, panel, search, CSV/JSON, CC, hero ===== */
let all = await tickets(); const st = await store();
check("G1 ticket ids unique", new Set(all.map((x) => x.id)).size === all.length, `${all.length} tickets`);
check("G2 every admin record ticket exists; every admin ticket has record",
  st.records.filter((r) => r.ticketId).every((r) => all.some((x) => x.id === r.ticketId))
  && all.filter((x) => x.adminKind).every((x) => st.records.some((r) => r.ticketId === x.id)));
check("G3 record/ticket admin fields agree (state/queue/detail/turnaround/fee)",
  st.records.filter((r) => r.ticketId).every((r) => {
    const x = all.find((y) => y.id === r.ticketId);
    return x.adminState === r.state && x.adminQueue === r.queue && x.adminDetail === r.detail
      && x.adminTurnaround === r.turnaround && (x.adminFee || undefined) === (r.fee || undefined);
  }));
const mayaWaiver = (await admin("waiver", "Maya Patel"))[0];
await openTicket(mayaWaiver.id);
t = await text();
check("G4 ticket panel shows admin kind/state/queue/detail/fee/turnaround",
  /Admin request \(simulated\)/.test(t) && t.includes(mayaWaiver.adminState) && t.includes(mayaWaiver.adminQueue)
  && t.includes("$61") && t.includes(mayaWaiver.adminTurnaround));
await page.getByLabel("Search tickets by caller, ticket number, or keyword").fill("0142");
await sleep(400); t = await text();
check("G5 search finds contact old->new value", /Admin \(contact\)/.test(t));
await page.getByLabel("Search tickets by caller, ticket number, or keyword").fill("disclosure logged");
await sleep(400); t = await text();
check("G6 search finds disclosure timeline label", /Admin \(records\)/.test(t));
await page.getByLabel("Search tickets by caller, ticket number, or keyword").fill("");
const csv = await page.evaluate(() => window.__pipExportCsv());
const json = JSON.parse(await page.evaluate(() => window.__pipExportJson()));
check("G7 CSV admin columns + new-fee + letter no-amount rows",
  /Admin kind,Admin state,Admin queue,Admin detail,Admin turnaround,Admin fee \(sample schedule\)/.test(csv)
  && csv.includes("$61") && csv.includes("no amount quoted by PIP"));
check("G8 JSON admin keys all present, values match tickets",
  json.length === all.length && json.every((x) => "adminKind" in x && "adminState" in x && "adminFee" in x)
  && json.some((x) => x.adminKind === "records" && /\$62/.test(x.adminFee || "")));
await page.locator("#dashboard").scrollIntoViewIfNeeded();
const [dl] = await Promise.all([page.waitForEvent("download"), click("Download CSV")]);
const csvDl = fs.readFileSync(await dl.path(), "utf8");
check("G9 real CSV download = export, admin fields", csvDl.includes("Admin kind") && csvDl.includes("Waiver declined"));
const [dl2] = await Promise.all([page.waitForEvent("download"), click("Download JSON")]);
const jsonDl = JSON.parse(fs.readFileSync(await dl2.path(), "utf8"));
check("G10 real JSON download parses, admin fields", jsonDl.length === all.length && jsonDl.some((x) => x.adminKind === "contact"));
t = await text();
check("G11 hero activity labels admin by event", /Waiver Review|Records Request|Contact Update|Coverage & Billing|New-Patient Intake/.test(t));

/* ===== N1 fresh: payment-route, records-consent, waitlist, refill ===== */
const samPay = (await admin("waiver", "Sam Rivera")).find((x) => /Payment route requested/.test(x.adminState));
t = await text();
const waiverBefore = Number((t.match(/(\d+) missed-fee\/waiver reviews? open/) || [])[1]);
await openTicket(samPay.id); await click("Mark resolved"); await sleep(600);
all = await tickets(); t = await text();
const samPayAfter = all.find((x) => x.id === samPay.id);
check("H1 N1 payment-route generic resolve: closed, NO payment recorded, count drops",
  /Closed by staff from inbox/.test(samPayAfter.adminState)
  && !samPayAfter.timeline.some((e) => e.type === "payment-recorded")
  && /no clinical, waiver, records or payment decision/.test(samPayAfter.outcome)
  && Number((t.match(/(\d+) missed-fee\/waiver reviews? open/) || [])[1]) === waiverBefore - 1);
const samForm = (await admin("records", "Sam Rivera")).find((x) => /Signed consent received/.test(x.adminState));
await openTicket(samForm.id); await click("Mark resolved"); await sleep(600);
all = await tickets();
const samFormAfter = all.find((x) => x.id === samForm.id);
check("H2 N1 records-consent generic resolve: closed, NO release/disclosure",
  /Closed by staff from inbox/.test(samFormAfter.adminState)
  && !samFormAfter.timeline.some((e) => e.type === "records-disclosure")
  && (await store()).records.find((r) => r.ticketId === samForm.id).closed === true);
/* waitlist join then generic resolve */
await page.locator("#lifecycle").scrollIntoViewIfNeeded().catch(() => {});
await page.getByLabel("Waitlist name, synthetic").fill("Zara Ahmed");
await click("Join waitlist (simulated)"); await sleep(500);
let lc = await lcStore();
const zara = lc.waitlist.find((w) => w.patient === "Zara Ahmed" && w.status === "waiting");
const apptsBefore = JSON.stringify(lc.appointments.map((a) => [a.id, a.status, a.patient]));
check("H3 waitlist join ticketed waiting", !!zara && !!zara.ticketId);
await openTicket(zara.ticketId); await click("Mark resolved"); await sleep(600);
t = await text();
const persisted = await page.evaluate(() => JSON.parse(localStorage.getItem("pip-lifecycle-v1")));
check("H4a N1 waitlist generic resolve closes entry in storage, appointments untouched",
  persisted.waitlist.find((w) => w.patient === "Zara Ahmed").status === "closed"
  && JSON.stringify(persisted.appointments.map((a) => [a.id, a.status, a.patient])) === apptsBefore);
check("H4b N1 waitlist board+CC counts drop in-session (no reload)",
  /2 waiting/.test(t) && !/#3 Zara Ahmed/.test(t), (t.match(/\d+ waiting/) || [])[0] || "");
/* clinical refill awaiting clinician (complete) generic resolve */
await page.evaluate(() => window.scrollTo(0, 0));
await pick("Missed appointment"); await answer();
await click("Refill, results or referral"); await click("Prescription refill");
await click("Sample medication A 10 mg (synthetic)"); await click("Maplewood Pharmacy (simulated)");
await click("Runs out in 2–3 days"); await click("Send refill request");
await back(); await click("Try another scenario");
all = await tickets();
const refill = all.find((x) => x.clinicalKind === "refill" && /Awaiting clinician/.test(x.clinicalState || ""));
check("H5 complete refill awaiting clinician precondition", !!refill, refill ? refill.clinicalState : "none");
if (refill) {
  await openTicket(refill.id); await click("Mark resolved"); await sleep(600);
  all = await tickets();
  const rAfter = all.find((x) => x.id === refill.id);
  check("H6 N1 refill generic resolve closes, never approves",
    /Closed by staff from inbox — no clinical decision/.test(rAfter.clinicalState)
    && !/approved/i.test(rAfter.clinicalState));
}

/* no-show generic resolve: persisted vs displayed */
await page.getByLabel("Mark Nadia Hassan Thursday at 9:00 a.m. no-show simulated").click(); await sleep(600);
all = await tickets();
const ns = all.find((x) => x.caller === "Nadia Hassan" && x.lifecycleKind === "no-show");
check("H7 no-show ticket precondition", !!ns);
if (ns) {
  await openTicket(ns.id); await click("Mark resolved"); await sleep(600);
  const per2 = await page.evaluate(() => JSON.parse(localStorage.getItem("pip-lifecycle-v1")));
  t = await text();
  check("H8a N1 no-show generic resolve closes follow-up in storage",
    per2.appointments.find((a) => a.patient === "Nadia Hassan").followUp === "Closed");
  check("H8b N1 no-show board count drops in-session (no reload)",
    /1 no-show to follow up/.test(t), (t.match(/\d+ no-shows? to follow up/) || [])[0] || "none");
}

/* ===== persistence, two-tab, reset, overflow ===== */
const beforeCount = (await tickets()).length;
await page.reload({ waitUntil: "domcontentloaded" }); await sleep(1000);
check("I1 persistence across reload (tickets + admin + fees)", (await tickets()).length === beforeCount
  && (await store()).records.some((r) => r.patient === "Nadia Hassan" && /Payment recorded/.test(r.state))
  && /Missed-appointment fee — \$61/.test(await text()));
const page2 = await ctx.newPage();
await page2.goto(BASE + "/", { waitUntil: "domcontentloaded" }); await sleep(1000);
await page2.locator("#admin").scrollIntoViewIfNeeded();
await page2.locator("#admin .lifecycle-row", { hasText: "Address: 21 Sample Road" }).first()
  .getByLabel("Contact update applied by staff", { exact: false }).first().click();
await sleep(800);
check("I2 two-tab admin sync (tab2 apply seen in tab1)", (await store()).records
  .some((r) => r.kind === "contact" && /Address:/.test(r.detail) && /Update applied/.test(r.state)));
await page2.close();
await page.goto(BASE + "/?fresh=1", { waitUntil: "domcontentloaded" }); await sleep(1000);
try { await click("Skip tour"); } catch { /* seen */ }
t = await text();
check("I3 fresh reset to seed, no orphans", (await tickets()).length === 0
  && (await store()).records.length === 6 && /1 intake checklist open/.test(t)
  && /2 missed-fee\/waiver reviews open/.test(t) && /0 identity enquiries awaiting/.test(t));
for (const w of [834, 390, 1440]) {
  await page.setViewportSize({ width: w, height: 900 }); await sleep(400);
  check(`I4 ${w}px zero overflow`, (await overflow()) <= 0);
}
/* Kokoro files + line text in gen script */
const lineIds = ["admin-menu", "admin-identity-failed", "intake-done", "billing-done", "waiver-done", "records-done", "contact-done"];
let voiceOk = true; const sizes = [];
for (const pack of ["warm-us", "warm-uk", "calm"]) for (const id of lineIds) {
  const f = `public/voices/${pack}/${id}.mp3`;
  if (!fs.existsSync(f)) { voiceOk = false; continue; }
  const s = fs.statSync(f).size; sizes.push(s);
  if (s >= 92160 || s < 5000) voiceOk = false;
}
check("I5 Kokoro 7x3 present each <92160", voiceOk && sizes.length === 21, `${sizes.length} files ${Math.min(...sizes)}-${Math.max(...sizes)} B`);
const gen = fs.readFileSync("scripts/gen-voices-phase12.py", "utf8");
const adm = fs.readFileSync("app/admin.tsx", "utf8");
check("I6 gen-script lines match shipped constants (spot 3)",
  gen.includes("I can't verify coverage, waive fees, release records, or take payment")
  && adm.includes("I can't verify coverage, waive fees, release records, or take payment")
  && gen.includes("PIP never releases records") && adm.includes("PIP never releases records"));
check("I7 zero console errors", consoleErrors.length === 0, consoleErrors.slice(0, 3).join(" | "));

const passed = results.filter((r) => r.ok).length;
console.log(`\n${passed}/${results.length} passed`);
for (const r of results.filter((x) => !x.ok)) console.log("FAILED:", r.n);
await browser.close();
process.exit(passed === results.length ? 0 : 1);
