// Phase 12 fix-round INDEPENDENT re-QA probe (D1 stale counts):
// fresh staleness hunt — generic Mark-resolved, queue-action close
// and two-tab close for waitlist / offer / no-show / late /
// reminder / clinical enquiry+refill+pharmacy / admin, asserting
// board(section) + Command Center strips + CC ticket counts +
// hero activity update in-session with NO reload; reverse: new
// record filed in tab 2 appears in tab 1 counts. Plus simulated
// linked-pending-reminder isolation, boundary spot, downloads,
// viewports. Headless, stubbed SpeechRecognition plainly.
// Run: node scripts/verify-phase12-fixround-independent.mjs [base]
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3212";
const results = []; const consoleErrors = [];
const check = (n, ok, d = "") => { results.push({ n, ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? " — " + d : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch();

async function newPage(ctx) {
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
  return wrap(page);
}
async function freshCtx() {
  const ctx = await browser.newContext({ timezoneId: "America/Toronto", viewport: { width: 1440, height: 950 }, acceptDownloads: true });
  const h = await newPage(ctx);
  await h.page.goto(BASE + "/?fresh=1", { waitUntil: "domcontentloaded" });
  await sleep(1000);
  try { await h.click("Skip tour"); } catch { /* seen */ }
  return { ctx, h };
}
function wrap(page) {
  const h = { page };
  h.click = async (name) => { await page.getByRole("button", { name, exact: false }).first().click(); await sleep(450); };
  h.label = async (aria) => { await page.getByLabel(aria, { exact: false }).first().click(); await sleep(550); };
  h.labelCount = (aria) => page.getByLabel(aria, { exact: false }).count();
  h.text = () => page.evaluate(() => document.body.innerText);
  h.tickets = () => page.evaluate(() => window.__pipTickets());
  h.lc = () => page.evaluate(() => window.__pipLifecycle());
  h.clin = () => page.evaluate(() => window.__pipClinical());
  h.adm = () => page.evaluate(() => window.__pipAdmin());
  h.raw = (key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "null"), key);
  h.openTicket = async (id) => {
    await page.locator("#tickets").scrollIntoViewIfNeeded();
    await page.locator("#tickets .ticket-item", { hasText: id }).first().click(); await sleep(450);
  };
  h.resolve = async (id) => { await h.openTicket(id); await h.click("Mark resolved"); await sleep(350); };
  h.joinWaitlist = async (name) => {
    await page.locator("#lifecycle").scrollIntoViewIfNeeded();
    await page.getByLabel("Waitlist name, synthetic").fill(name);
    await h.click("Join waitlist (simulated)"); await sleep(300);
    const s = await h.lc();
    return s.waitlist.find((w) => w.patient === name && w.status === "waiting");
  };
  h.snap = async () => {
    const t = await page.evaluate(() => ({
      lc: document.querySelector("#lifecycle")?.innerText || "",
      clin: document.querySelector("#clinical")?.innerText || "",
      adm: document.querySelector("#admin")?.innerText || "",
      dash: document.querySelector("#dashboard")?.innerText || "",
      hero: document.querySelector(".activity-stack")?.innerText || "",
    }));
    const n = (txt, re) => { const m = txt.match(re); return m ? Number(m[1]) : NaN; };
    const board = {
      booked: n(t.lc, /(\d+) booked ·/), open: n(t.lc, /· (\d+) open ·/),
      waiting: n(t.lc, /(\d+) waiting/), offers: n(t.lc, /(\d+) offers? pending/),
      reminders: n(t.lc, /(\d+) reminders? pending/),
      noShows: n(t.lc, /(\d+) no-shows? to follow up/),
      late: n(t.lc, /(\d+) late decisions? pending/),
      refills: n(t.clin, /(\d+) refills? awaiting\s+clinician review/),
      pharmacy: n(t.clin, /(\d+) pharmacy clarifications? open/),
      clinEnq: n(t.clin, /(\d+) identity\/referral enquir(?:y|ies) awaiting/),
      intake: n(t.adm, /(\d+) intake checklists? open/),
      billing: n(t.adm, /(\d+) coverage\/billing enquir(?:y|ies) open/),
      waiver: n(t.adm, /(\d+) missed-fee\/waiver reviews? open/),
      records: n(t.adm, /(\d+) document\/records requests? open/),
      contact: n(t.adm, /(\d+) contact updates? open/),
      admEnq: n(t.adm, /(\d+) identity enquir(?:y|ies) awaiting/),
    };
    const cc = {
      booked: n(t.dash, /Shared schedule board: (\d+) booked/),
      open: n(t.dash, /booked · (\d+) open ·/),
      waiting: n(t.dash, /(\d+) on\s+the waitlist/),
      offers: n(t.dash, /(\d+) backfill offers? pending/),
      reminders: n(t.dash, /(\d+) simulated reminders? awaiting/),
      noShows: n(t.dash, /(\d+) no-shows? awaiting\s+follow-up/),
      late: n(t.dash, /(\d+) late-arrival\s+decisions? pending/),
      refills: n(t.dash, /(\d+) refills? awaiting clinician\s+review/),
      pharmacy: n(t.dash, /(\d+) pharmacy clarifications? open/),
      clinEnq: n(t.dash, /(\d+) identity\/referral enquir(?:y|ies) awaiting/),
      intake: n(t.dash, /(\d+) new-patient intakes? open/),
      billing: n(t.dash, /(\d+) coverage\/billing enquir(?:y|ies) open/),
      waiver: n(t.dash, /(\d+) missed-fee\/waiver reviews? open/),
      records: n(t.dash, /(\d+) document\/records requests? open/),
      contact: n(t.dash, /(\d+) contact updates? open/),
      admEnq: n(t.dash, /(\d+) identity enquir(?:y|ies) awaiting/),
    };
    const tickets = {
      total: n(t.dash, /Ticket counts — Total (\d+)/),
      open: n(t.dash, /· Open (\d+) ·/),
      resolved: n(t.dash, /· Resolved (\d+) ·/),
    };
    return { board, cc, tickets, hero: t.hero };
  };
  return h;
}
const moved = (before, after, spec) => Object.entries(spec).every(([k, d]) =>
  after.board[k] === before.board[k] + d && after.cc[k] === before.cc[k] + d
  && after.board[k] === after.cc[k]);
const diag = (before, after, spec) => Object.keys(spec).map((k) =>
  `${k} board ${before.board[k]}->${after.board[k]} cc ${before.cc[k]}->${after.cc[k]}`).join("; ");

/* ===== A. Generic Mark-resolved, in-session ===== */
{
  const { ctx, h } = await freshCtx();
  let before = await h.snap();
  check("A0 seed board=CC all kinds", moved(before, before, { waiting: 0, offers: 0, reminders: 0, noShows: 0, late: 0, refills: 0, pharmacy: 0, clinEnq: 0, intake: 0, waiver: 0, records: 0, contact: 0 }),
    diag(before, before, { waiting: 0, reminders: 0, noShows: 0 }));

  const w = await h.joinWaitlist("QA Wait A");
  let after = await h.snap();
  check("A1 waitlist join: board+CC+hero+CC-total update", moved(before, after, { waiting: 1 })
    && after.tickets.total === before.tickets.total + 1 && /QA Wait A/.test(after.hero), diag(before, after, { waiting: 1 }));
  before = after;
  await h.resolve(w.ticketId);
  after = await h.snap();
  check("A2 waitlist generic resolve: board+CC drop, row gone, hero/CC resolved update, no reload",
    moved(before, after, { waiting: -1 }) && (await h.labelCount("Remove QA Wait A from waitlist")) === 0
    && after.tickets.resolved === before.tickets.resolved + 1 && after.tickets.open === before.tickets.open - 1
    && !/Joined the Waitlist/.test(after.hero), diag(before, after, { waiting: -1 }));

  await h.page.locator("#lifecycle").scrollIntoViewIfNeeded();
  before = await h.snap();
  await h.page.getByRole("button", { name: /Offer .* to waitlist/ }).first().click(); await sleep(600);
  after = await h.snap();
  const offer = (await h.lc()).offers.find((o) => o.status === "pending");
  check("A3 offer created: board+CC offers+1, waiting unchanged", !!offer && moved(before, after, { offers: 1, waiting: 0 }), diag(before, after, { offers: 1 }));
  before = after;
  await h.resolve(offer.ticketId);
  after = await h.snap();
  check("A4 offer generic resolve: board+CC offers drop, accept button gone",
    moved(before, after, { offers: -1, waiting: 0 }) && (await h.labelCount(`Accept backfill offer for ${offer.patient}`)) === 0,
    diag(before, after, { offers: -1 }));

  before = await h.snap();
  await h.label("Mark Tom Becker Thursday at 11:30 a.m. no-show simulated");
  after = await h.snap();
  const ns = (await h.lc()).appointments.find((a) => a.patient === "Tom Becker");
  check("A5 no-show marked: board+CC noShows+1", moved(before, after, { noShows: 1 }), diag(before, after, { noShows: 1 }));
  before = after;
  await h.resolve(ns.ticketId);
  after = await h.snap();
  const nsAfter = (await h.raw("pip-lifecycle-v1")).appointments.find((a) => a.patient === "Tom Becker");
  check("A6 no-show generic resolve: board+CC drop, follow-up row gone, appt still no-show/Closed",
    moved(before, after, { noShows: -1 }) && (await h.labelCount("Decline follow-up for Tom Becker")) === 0
    && nsAfter.status === "no-show" && nsAfter.followUp === "Closed", diag(before, after, { noShows: -1 }));

  before = await h.snap();
  await h.label("Report Grace Liu running 25 minutes late");
  after = await h.snap();
  const lateT = (await h.tickets()).find((x) => x.lifecycleKind === "late" && /Staff decision pending/.test(x.lifecycleState || ""));
  check("A7 late 25: board+CC late+1, hero staff-decision", !!lateT && moved(before, after, { late: 1 }) && /Late Arrival/.test(after.hero), diag(before, after, { late: 1 }));
  before = after;
  await h.resolve(lateT.id);
  after = await h.snap();
  check("A8 late generic resolve: board+CC late drop, override button gone",
    moved(before, after, { late: -1 }) && (await h.labelCount("See Grace Liu anyway staff override")) === 0, diag(before, after, { late: -1 }));

  before = await h.snap();
  await h.label("Queue simulated reminder for Chris Novak Monday at 10:00 a.m.");
  after = await h.snap();
  const remRaw = (await h.raw("pip-lifecycle-v1")).reminders.find((r) => r.patient === "Chris Novak" && r.status === "pending");
  check("A9 reminder queued: board+CC reminders+1, NO ticketId in normal flow (generic resolve N/A)",
    moved(before, after, { reminders: 1 }) && !!remRaw && !remRaw.ticketId, diag(before, after, { reminders: 1 }));
  before = after;
  await h.label("Confirm reminder for Chris Novak");
  after = await h.snap();
  check("A10 reminder queue-confirm: board+CC reminders drop, hero Reminder Confirmed",
    moved(before, after, { reminders: -1 }) && /Reminder Confirmed/.test(after.hero), diag(before, after, { reminders: -1 }));

  // Simulated linked pending reminder, isolated: link to a waitlist
  // ticket but retire the waitlist entry in storage so ONLY the
  // reminder branch can move the reminder count.
  const link = await h.joinWaitlist("QA Link A");
  await h.label("Queue simulated reminder for Elena Petrova Friday at 1:30 p.m.");
  await h.page.evaluate((ticketId) => {
    const s = JSON.parse(localStorage.getItem("pip-lifecycle-v1"));
    const r = s.reminders.filter((x) => x.status === "pending" && x.patient === "Elena Petrova").pop();
    r.ticketId = ticketId;
    const wEntry = s.waitlist.find((x) => x.ticketId === ticketId);
    if (wEntry) wEntry.status = "left";
    localStorage.setItem("pip-lifecycle-v1", JSON.stringify(s));
  }, link.ticketId);
  await h.page.reload({ waitUntil: "domcontentloaded" }); await sleep(1000);
  try { await h.click("Skip tour"); } catch { /* seen */ }
  before = await h.snap();
  await h.resolve(link.ticketId);
  after = await h.snap();
  const remAfter = (await h.raw("pip-lifecycle-v1")).reminders.find((r) => r.patient === "Elena Petrova");
  check("A11 SIMULATED linked pending reminder generic resolve: reminders drop, waiting unchanged, status closed",
    moved(before, after, { reminders: -1, waiting: 0 }) && remAfter.status === "closed", diag(before, after, { reminders: -1, waiting: 0 }));
  await ctx.close();
}

/* ===== A2. Clinical refill + enquiry generic; admin generic ===== */
{
  const { ctx, h } = await freshCtx();
  await h.click("Answer the call"); try { await h.click("Got it"); } catch { /* seen */ }
  await h.click("Refill, results or referral"); await h.click("Prescription refill");
  await h.click("Sample medication B 5 mg (synthetic)");
  await h.click("Riverside Pharmacy (simulated)"); await h.click("Already out");
  const before0 = await h.snap();
  await h.click("Send refill request"); await h.click("Back to my call");
  let after = await h.snap();
  const refillT = (await h.tickets()).find((x) => x.clinicalKind === "refill");
  check("A12 refill filed: section+CC refills+1, hero refill card", !!refillT && moved(before0, after, { refills: 1 }) && /Refill/.test(after.hero), diag(before0, after, { refills: 1 }));
  let before = after;
  await h.resolve(refillT.id);
  after = await h.snap();
  const refillAfter = (await h.tickets()).find((x) => x.id === refillT.id);
  check("A13 refill generic resolve: section+CC drop, closed-by-staff, never approved, hero updates",
    moved(before, after, { refills: -1 }) && /Closed by staff from inbox/.test(refillAfter.clinicalState)
    && !/approved/i.test(refillAfter.clinicalState) && /Closed by staff/.test(after.hero), diag(before, after, { refills: -1 }));
  await ctx.close();
}
{
  const { ctx, h } = await freshCtx();
  await h.page.locator(".scenario-picker button", { hasText: "Reschedule / cancel" }).first().click(); await sleep(450);
  await h.click("Answer the call"); try { await h.click("Got it"); } catch { /* seen */ }
  await h.click("Refill, results or referral"); await h.click("Test results enquiry");
  const before0 = await h.snap();
  await h.click("I'm Maya Patel, reference 1042"); await h.click("Back to my call");
  let after = await h.snap();
  const enqT = (await h.tickets()).find((x) => x.identityState === "failed");
  check("A14 clinical enquiry filed (identity fail): section+CC clinEnq+1", !!enqT && moved(before0, after, { clinEnq: 1 }), diag(before0, after, { clinEnq: 1 }));
  let before = after;
  await h.resolve(enqT.id);
  after = await h.snap();
  check("A15 clinical enquiry generic resolve: section+CC drop, close button gone",
    moved(before, after, { clinEnq: -1 }) && (await h.labelCount("Close enquiry for Sam Rivera")) === 0, diag(before, after, { clinEnq: -1 }));
  await ctx.close();
}
{
  const { ctx, h } = await freshCtx();
  const cases = [
    ["intake", "Forms pack sent for Elena Petrova simulated", "intake"],
    ["records", "Signed consent received for Chris Novak simulated", "records"],
    ["contact", "Callback to confirm contact update for Ruth Adler simulated", "contact"],
  ];
  for (const [kind, aria, key] of cases) {
    await h.page.locator("#admin").scrollIntoViewIfNeeded();
    await h.label(aria);
    const rec = (await h.adm()).records.find((r) => r.kind === kind && r.ticketId);
    const before = await h.snap();
    await h.resolve(rec.ticketId);
    const after = await h.snap();
    const recAfter = (await h.raw("pip-admin-v1")).records.find((r) => r.id === rec.id);
    check(`A16 admin ${kind} generic resolve: section+CC drop, closed no-decision`,
      moved(before, after, { [key]: -1 }) && recAfter.closed === true
      && /no waiver, release, payment or update/.test(recAfter.state), diag(before, after, { [key]: -1 }));
  }
  await ctx.close();
}

/* ===== B. Queue-action close, in-session ===== */
{
  const { ctx, h } = await freshCtx();
  await h.joinWaitlist("QA Wait B");
  let before = await h.snap();
  await h.label("Remove QA Wait B from waitlist");
  let after = await h.snap();
  check("B1 waitlist queue-leave: board+CC drop", moved(before, after, { waiting: -1 }), diag(before, after, { waiting: -1 }));

  before = await h.snap();
  await h.page.getByRole("button", { name: /Offer .* to waitlist/ }).first().click(); await sleep(600);
  const offer1 = (await h.lc()).offers.find((o) => o.status === "pending");
  after = await h.snap();
  check("B2 offer to first waiter: offers+1 board+CC", !!offer1 && moved(before, after, { offers: 1 }), diag(before, after, { offers: 1 }));
  before = after;
  await h.label(`Accept backfill offer for ${offer1.patient}`);
  after = await h.snap();
  // Elena accepts an earlier slot: her later Fri 1:30 slot frees and
  // chains to Chris, so offers/booked/open net-hold while waiting
  // drops — board+CC must track that exactly, hero shows accepted.
  const chained = (await h.lc()).offers.find((o) => o.status === "pending");
  check("B3 offer queue-accept chains freed later slot: waiting-1, offers/booked/open net-hold board+CC, hero accepted",
    moved(before, after, { offers: 0, waiting: -1, booked: 0, open: 0 })
    && !!chained && chained.patient === "Chris Novak" && /Friday at 1:30/.test(chained.slotLabel)
    && /Backfill Accepted/.test(after.hero),
    diag(before, after, { offers: 0, waiting: -1 }) + ` chained=${chained?.patient} ${chained?.slotLabel}`);
  before = after;
  await h.label(`Decline backfill offer for ${chained.patient}`);
  after = await h.snap();
  check("B4 offer queue-decline, no next waiter: board+CC offers drop",
    moved(before, after, { offers: -1, waiting: 0 }), diag(before, after, { offers: -1 }));

  // Expiry chain: two fresh waiters behind Chris; expire repeatedly,
  // count holds while chaining, drops when exhausted, tracking
  // storage at every step.
  await h.joinWaitlist("QA Wait B2"); await h.joinWaitlist("QA Wait B3");
  await h.page.getByRole("button", { name: /Offer .* to waitlist/ }).first().click(); await sleep(600);
  let cur = (await h.lc()).offers.find((o) => o.status === "pending");
  let steps = 0; let tracked = !!cur; let exhausted = false;
  while (cur && steps < 5) {
    const b = await h.snap();
    await h.label(`Simulate offer expiry for ${cur.patient}`);
    const a = await h.snap();
    const pending = (await h.lc()).offers.filter((o) => o.status === "pending").length;
    tracked = tracked && a.board.offers === pending && a.cc.offers === pending;
    cur = (await h.lc()).offers.find((o) => o.status === "pending");
    steps++;
    if (!cur) exhausted = a.board.offers === b.board.offers - 1 && a.cc.offers === b.cc.offers - 1;
  }
  check("B5 offer expiry chain: board+CC track storage each step, drop on exhaust",
    tracked && exhausted && steps >= 2, `steps=${steps}`);

  await h.label("Mark Tom Becker Thursday at 11:30 a.m. no-show simulated");
  before = await h.snap();
  await h.label("Decline follow-up for Tom Becker");
  after = await h.snap();
  check("B6 no-show queue-decline: board+CC drop, hero declined", moved(before, after, { noShows: -1 }) && /Follow-Up Declined/.test(after.hero), diag(before, after, { noShows: -1 }));

  await h.label("Report Grace Liu running 25 minutes late");
  before = await h.snap();
  await h.label("See Grace Liu anyway staff override");
  after = await h.snap();
  check("B7 late queue-override: board+CC late drop", moved(before, after, { late: -1 }), diag(before, after, { late: -1 }));

  await h.label("Queue simulated reminder for Chris Novak Monday at 10:00 a.m.");
  before = await h.snap();
  await h.label("Cancel appointment from reminder for Chris Novak");
  after = await h.snap();
  check("B8 reminder queue-cancel: reminders-1 booked-1 open+1 board+CC",
    moved(before, after, { reminders: -1, booked: -1, open: 1 }), diag(before, after, { reminders: -1, booked: -1 }));

  before = await h.snap();
  await h.page.locator("#clinical").scrollIntoViewIfNeeded();
  await h.label("Pharmacy clarification for Sam Rivera answered by clinician simulated");
  after = await h.snap();
  check("B9 clinical pharmacy queue-answered: section+CC pharmacy drop", moved(before, after, { pharmacy: -1 }), diag(before, after, { pharmacy: -1 }));

  await h.page.locator("#admin").scrollIntoViewIfNeeded();
  before = await h.snap();
  await h.label("Waiver approved by staff for Nadia Hassan simulated");
  after = await h.snap();
  check("B10 admin waiver queue-approve: section+CC waiver drop, hero waiver", moved(before, after, { waiver: -1 }) && /Waiver/.test(after.hero), diag(before, after, { waiver: -1 }));
  before = after;
  await h.label("Contact update applied by staff for Ruth Adler simulated");
  after = await h.snap();
  check("B11 admin contact queue-apply: section+CC contact drop", moved(before, after, { contact: -1 }), diag(before, after, { contact: -1 }));
  before = after;
  await h.label("Records request declined by staff for Chris Novak simulated");
  after = await h.snap();
  check("B12 admin records queue-decline: section+CC records drop", moved(before, after, { records: -1 }), diag(before, after, { records: -1 }));
  await ctx.close();
}
{
  const { ctx, h } = await freshCtx();
  await h.click("Answer the call"); try { await h.click("Got it"); } catch { /* seen */ }
  await h.click("Refill, results or referral"); await h.click("Prescription refill");
  await h.click("Sample medication A 10 mg (synthetic)");
  await h.click("Maplewood Pharmacy (simulated)"); await h.click("Runs out next week");
  await h.click("Send refill request"); await h.click("Back to my call");
  const before = await h.snap();
  await h.page.locator("#clinical").scrollIntoViewIfNeeded();
  await h.label("Clinician approved refill for Maya Patel simulated");
  const after = await h.snap();
  check("B13 refill queue-approve: section+CC refills drop", moved(before, after, { refills: -1 }), diag(before, after, { refills: -1 }));
  await ctx.close();
}

/* ===== C. Two-tab: close in tab2 -> tab1; file in tab2 -> tab1 ===== */
{
  const { ctx, h: tab1 } = await freshCtx();
  const tab2 = await newPage(ctx);
  await tab2.page.goto(BASE + "/", { waitUntil: "domcontentloaded" }); await sleep(1000);
  try { await tab2.click("Skip tour"); } catch { /* seen */ }

  let before = await tab1.snap();
  const w = await tab2.joinWaitlist("QA Tab Wait");
  await sleep(700);
  let after = await tab1.snap();
  check("C1 REVERSE waitlist filed tab2: tab1 board+CC+hero+total update, no reload",
    moved(before, after, { waiting: 1 }) && /QA Tab Wait/.test(after.hero)
    && after.tickets.total === before.tickets.total + 1, diag(before, after, { waiting: 1 }));
  before = after;
  await tab2.resolve(w.ticketId); await sleep(700);
  after = await tab1.snap();
  check("C2 waitlist generic resolve tab2: tab1 board+CC drop, row gone",
    moved(before, after, { waiting: -1 }) && (await tab1.labelCount("Remove QA Tab Wait from waitlist")) === 0,
    diag(before, after, { waiting: -1 }));

  before = await tab1.snap();
  await tab2.label("Queue simulated reminder for Chris Novak Monday at 10:00 a.m."); await sleep(700);
  after = await tab1.snap();
  check("C3 REVERSE reminder queued tab2 (storage-only, no ticket): tab1 reminders+1 board+CC",
    moved(before, after, { reminders: 1 }), diag(before, after, { reminders: 1 }));
  before = after;
  await tab2.label("Confirm reminder for Chris Novak"); await sleep(700);
  after = await tab1.snap();
  check("C4 reminder queue-confirm tab2: tab1 reminders drop, hero confirmed",
    moved(before, after, { reminders: -1 }) && /Reminder Confirmed/.test(after.hero), diag(before, after, { reminders: -1 }));

  before = await tab1.snap();
  await tab2.label("Report Grace Liu running 25 minutes late"); await sleep(700);
  after = await tab1.snap();
  check("C5 REVERSE late filed tab2: tab1 late+1 board+CC", moved(before, after, { late: 1 }), diag(before, after, { late: 1 }));
  before = after;
  await tab2.label("See Grace Liu anyway staff override"); await sleep(700);
  after = await tab1.snap();
  check("C6 late queue-override tab2: tab1 late drop, override button gone",
    moved(before, after, { late: -1 }) && (await tab1.labelCount("See Grace Liu anyway staff override")) === 0, diag(before, after, { late: -1 }));

  before = await tab1.snap();
  await tab2.label("Mark Tom Becker Thursday at 11:30 a.m. no-show simulated"); await sleep(700);
  after = await tab1.snap();
  const ns = (await tab2.lc()).appointments.find((a) => a.patient === "Tom Becker");
  check("C7 REVERSE no-show marked tab2: tab1 noShows+1 board+CC", moved(before, after, { noShows: 1 }), diag(before, after, { noShows: 1 }));
  before = after;
  await tab2.resolve(ns.ticketId); await sleep(700);
  after = await tab1.snap();
  check("C8 no-show generic resolve tab2: tab1 board+CC drop", moved(before, after, { noShows: -1 }), diag(before, after, { noShows: -1 }));

  before = await tab1.snap();
  await tab2.page.locator("#lifecycle").scrollIntoViewIfNeeded();
  await tab2.page.getByRole("button", { name: /Offer .* to waitlist/ }).first().click(); await sleep(900);
  after = await tab1.snap();
  const offer = (await tab2.lc()).offers.find((o) => o.status === "pending");
  check("C9 REVERSE offer created tab2: tab1 offers+1 board+CC", !!offer && moved(before, after, { offers: 1 }), diag(before, after, { offers: 1 }));
  before = after;
  await tab2.label(`Accept backfill offer for ${offer.patient}`); await sleep(700);
  after = await tab1.snap();
  const chainedC = (await tab1.lc()).offers.find((o) => o.status === "pending");
  check("C10 offer queue-accept tab2 chains freed later slot: tab1 waiting-1, offers/booked net-hold board+CC",
    moved(before, after, { offers: 0, waiting: -1, booked: 0, open: 0 })
    && !!chainedC && chainedC.patient !== offer.patient,
    diag(before, after, { offers: 0, waiting: -1 }) + ` chained=${chainedC?.patient}`);

  await tab1.page.locator("#clinical").scrollIntoViewIfNeeded();
  await tab1.label("Route pharmacy clarification for Sam Rivera to prescriber simulated");
  await sleep(700);
  const pharm = (await tab1.clin()).records.find((r) => r.kind === "pharmacy" && r.patient === "Sam Rivera");
  before = await tab1.snap();
  await tab2.resolve(pharm.ticketId); await sleep(700);
  after = await tab1.snap();
  check("C11 clinical pharmacy generic resolve tab2: tab1 section+CC drop, hero closed",
    moved(before, after, { pharmacy: -1 }) && /Closed by staff/.test(after.hero), diag(before, after, { pharmacy: -1 }));

  await tab1.page.locator("#admin").scrollIntoViewIfNeeded();
  await tab1.label("Forms pack sent for Elena Petrova simulated");
  await sleep(700);
  const intake = (await tab1.adm()).records.find((r) => r.kind === "intake" && r.ticketId);
  before = await tab1.snap();
  await tab2.resolve(intake.ticketId); await sleep(700);
  after = await tab1.snap();
  check("C12 admin intake generic resolve tab2: tab1 section+CC drop", moved(before, after, { intake: -1 }), diag(before, after, { intake: -1 }));

  before = await tab1.snap();
  await tab2.click("Answer the call"); try { await tab2.click("Got it"); } catch { /* seen */ }
  await tab2.click("Admin, coverage or fees"); await tab2.click("New-patient intake");
  await tab2.click("My details are as stated (synthetic)");
  await tab2.click("Extended health (sample)");
  await tab2.click("Maplewood Pharmacy (simulated)");
  await tab2.click("No records to transfer");
  await tab2.click("Send intake checklist"); await tab2.click("Back to my call");
  await sleep(700);
  after = await tab1.snap();
  check("C13 REVERSE admin intake filed tab2 call: tab1 intake+1 section+CC, hero intake",
    moved(before, after, { intake: 1 }) && /Intake/.test(after.hero), diag(before, after, { intake: 1 }));

  before = after;
  await tab2.click("Refill, results or referral"); await tab2.click("Prescription refill");
  await tab2.click("Sample medication B 5 mg (synthetic)");
  await tab2.click("Riverside Pharmacy (simulated)"); await tab2.click("Already out");
  await tab2.click("Send refill request"); await tab2.click("Back to my call");
  await sleep(700);
  after = await tab1.snap();
  check("C14 REVERSE clinical refill filed tab2 call: tab1 refills+1 section+CC, hero refill",
    moved(before, after, { refills: 1 }) && /Refill/.test(after.hero), diag(before, after, { refills: 1 }));

  const cardInputs = await tab1.page.evaluate(() => [...document.querySelectorAll("input,textarea,select")]
    .filter((el) => /card|cvc|cvv|expir|bank|password|health.?card|ohip number|sin\b/i.test(
      `${el.getAttribute("aria-label") || ""} ${el.getAttribute("placeholder") || ""} ${el.getAttribute("name") || ""} ${el.getAttribute("autocomplete") || ""}`)).length);
  const admAmounts = await tab1.page.evaluate(() => {
    const el = document.querySelector("#admin");
    return [...new Set([...(el ? el.innerText.matchAll(/\$(\d+)/g) : [])].map((m) => m[1]))].sort();
  });
  check("D1 boundary: zero card/CVC/expiry/bank/password/health-card inputs", cardInputs === 0);
  check("D2 admin amounts only sample schedule defaults", JSON.stringify(admAmounts) === JSON.stringify(["25", "30", "40", "75"]), admAmounts.join(","));

  await tab1.page.locator("#dashboard").scrollIntoViewIfNeeded();
  const [dl] = await Promise.all([tab1.page.waitForEvent("download"), tab1.click("Download CSV")]);
  const csv = fs.readFileSync(await dl.path(), "utf8");
  const [dl2] = await Promise.all([tab1.page.waitForEvent("download"), tab1.click("Download JSON")]);
  const json = JSON.parse(fs.readFileSync(await dl2.path(), "utf8"));
  const ticketCount = (await tab1.tickets()).length;
  check("D3 real CSV download: header + closed-state rows", csv.includes("Admin kind") && /Closed by staff from inbox/.test(csv));
  check("D4 real JSON download: all tickets, admin/clinical fields", Array.isArray(json) && json.length === ticketCount
    && json.every((x) => "adminKind" in x && "clinicalKind" in x), `json=${json.length} tickets=${ticketCount}`);

  for (const wdt of [390, 834, 1440]) {
    await tab1.page.setViewportSize({ width: wdt, height: 900 }); await sleep(500);
    const ov = await tab1.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(`D5 viewport ${wdt} zero overflow`, ov <= 0, `overflow=${ov}`);
  }
  await ctx.close();
}

/* ===== C2. Clinical enquiry two-tab generic ===== */
{
  const { ctx, h: tab1 } = await freshCtx();
  const tab2 = await newPage(ctx);
  await tab2.page.goto(BASE + "/", { waitUntil: "domcontentloaded" }); await sleep(1000);
  try { await tab2.click("Skip tour"); } catch { /* seen */ }
  await tab1.page.locator(".scenario-picker button", { hasText: "Reschedule / cancel" }).first().click(); await sleep(450);
  await tab1.click("Answer the call"); try { await tab1.click("Got it"); } catch { /* seen */ }
  await tab1.click("Refill, results or referral"); await tab1.click("Test results enquiry");
  await tab1.click("I'm Maya Patel, reference 1042"); await tab1.click("Back to my call");
  await sleep(700);
  const before = await tab1.snap();
  const enqT = (await tab1.tickets()).find((x) => x.identityState === "failed");
  await tab2.resolve(enqT.id); await sleep(700);
  const after = await tab1.snap();
  check("C15 clinical enquiry generic resolve tab2: tab1 section+CC drop",
    moved(before, after, { clinEnq: -1 }), diag(before, after, { clinEnq: -1 }));
  await ctx.close();
}

check("Z1 zero console errors (all pages)", consoleErrors.length === 0, consoleErrors.slice(0, 3).join(" | "));
const passed = results.filter((r) => r.ok).length;
console.log(`\n${passed}/${results.length} passed`);
await browser.close();
process.exit(passed === results.length ? 0 : 1);
