// Phase 10 fix-round INDEPENDENT re-QA adversarial probe — fresh
// sequences around the D1-D9 fixes, not the builder's probe.
// Headless, stubbed SpeechRecognition, external routes aborted.
// Run: node scripts/verify-phase10-fixround-independent.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3201";
const results = []; const consoleErrors = [];
const check = (n, ok, d = "") => { results.push({ n, ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? " — " + d : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch();

async function freshPage(viewport = { width: 1440, height: 950 }) {
  const ctx = await browser.newContext({ timezoneId: "America/Toronto", viewport, acceptDownloads: true });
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
  await sleep(1000);
  try { await page.getByRole("button", { name: /Skip tour/ }).first().click({ timeout: 1500 }); await sleep(300); } catch {}
  const h = {
    ctx, page,
    click: async (name) => { await page.getByRole("button", { name, exact: false }).first().click(); await sleep(450); },
    label: async (label) => { await page.getByLabel(label, { exact: false }).first().click(); await sleep(450); },
    text: () => page.evaluate(() => document.body.innerText),
    lcText: () => page.evaluate(() => document.querySelector("#lifecycle")?.innerText || ""),
    tickets: () => page.evaluate(() => window.__pipTickets()),
    store: () => page.evaluate(() => window.__pipLifecycle()),
    scrollLc: async () => { await page.locator("#lifecycle").scrollIntoViewIfNeeded(); await sleep(200); },
    pending: async () => (await h.store()).offers.filter((o) => o.status === "pending"),
    bookedOf: async (name) => (await h.store()).appointments.filter(
      (a) => a.patient === name && (a.status === "booked" || a.status === "confirmed" || a.status === "checked-in-late")),
    appt: async (id) => (await h.store()).appointments.find((a) => a.id === id),
    summary: async () => {
      const lc = await h.lcText(); const t = await h.text();
      const b = lc.match(/(\d+) booked · (\d+) open · (\d+) waiting · (\d+) offers? pending · (\d+) reminders? pending · (\d+) no-shows? to follow up · (\d+) late decisions? pending/);
      const cc = t.match(/Shared schedule board: (\d+) booked · (\d+) open · (\d+) on\s*the waitlist · (\d+) backfill offers? pending · (\d+) simulated reminders? awaiting a\s*response · (\d+) no-shows? awaiting\s*follow-up · (\d+) late-arrival\s*decisions? pending/);
      return { board: b?.slice(1), cc: cc?.slice(1) };
    },
    inject: async (fn) => {
      await page.evaluate(fn); await page.reload({ waitUntil: "domcontentloaded" });
      await sleep(900); await h.scrollLc();
    },
  };
  return h;
}

/* ===== S1. Three slots freeing, two waiters ===== */
{
  const h = await freshPage(); await h.scrollLc();
  await h.label("Mark Tom Becker Thursday at 11:30 a.m. cancelled simulated");
  await h.label("Mark Nadia Hassan Thursday at 9:00 a.m. cancelled simulated");
  await h.label("Cancel appointment from reminder for Grace Liu");
  let p = await h.pending();
  check("S1a 3 freed/2 waiters: Elena+Chris one each, 3rd rests open",
    p.length === 2 && p.some((o) => o.patient === "Elena Petrova" && o.apptId === "thu-1130")
    && p.some((o) => o.patient === "Chris Novak" && o.apptId === "thu-0900")
    && (await h.appt("fri-0930")).status === "open",
    p.map((o) => `${o.patient}:${o.apptId}`).join(","));
  await h.label("Decline backfill offer for Elena Petrova");
  p = await h.pending();
  check("S1b Elena declines Thu11:30: no re-offer while Chris holds one (Elena tried, Chris busy)",
    p.length === 1 && p[0].patient === "Chris Novak" && (await h.appt("thu-1130")).status === "open",
    p.map((o) => `${o.patient}:${o.apptId}`).join(","));
  await h.label("Decline backfill offer for Chris Novak");
  p = await h.pending();
  check("S1c Chris declines Thu9:00: passes to Elena (not tried for that slot)",
    p.length === 1 && p[0].patient === "Elena Petrova" && p[0].apptId === "thu-0900",
    p.map((o) => `${o.patient}:${o.apptId}`).join(","));
  await h.label("Offer Friday at 9:30 a.m. to waitlist");
  p = await h.pending();
  check("S1d staff offer Fri9:30 skips pending-holder Elena, reaches Chris",
    p.length === 2 && p.some((o) => o.patient === "Chris Novak" && o.apptId === "fri-0930"),
    p.map((o) => `${o.patient}:${o.apptId}`).join(","));
  await h.label("Accept backfill offer for Elena Petrova");
  await h.label("Accept backfill offer for Chris Novak");
  const s = await h.store();
  check("S1e both accept: one booking each, later slots freed once, waitlist empty, no pending",
    (await h.bookedOf("Elena Petrova")).length === 1
    && (await h.bookedOf("Chris Novak")).length === 1
    && (await h.appt("fri-1330")).status === "open" && (await h.appt("mon-1000")).status === "open"
    && s.waitlist.filter((w) => w.status === "waiting").length === 0
    && (await h.pending()).length === 0,
    `elena=${(await h.bookedOf("Elena Petrova")).map((a) => a.slotLabel)} chris=${(await h.bookedOf("Chris Novak")).map((a) => a.slotLabel)}`);
  const tk = await h.tickets();
  check("S1f no orphan pending-offer ticket after accepts",
    !tk.some((x) => x.lifecycleKind === "backfill" && /Offer pending/.test(x.lifecycleState || "")),
    tk.filter((x) => x.lifecycleKind === "backfill").map((x) => x.lifecycleState).join(" | "));
  await h.ctx.close();
}

/* ===== S2. Offer expiry vs holder leaving waitlist, both orders ===== */
{
  const h = await freshPage(); await h.scrollLc();
  await h.label("Cancel appointment from reminder for Grace Liu");
  await h.label("Remove Elena Petrova from waitlist");
  let p = await h.pending();
  check("S2a holder leaves: offer withdrawn, passes to Chris, Elena expiry button gone",
    p.length === 1 && p[0].patient === "Chris Novak"
    && (await h.page.getByLabel("Simulate offer expiry for Elena Petrova").count()) === 0);
  await h.label("Simulate offer expiry for Chris Novak");
  p = await h.pending(); const s = await h.store();
  check("S2b Chris expiry after Elena left: slot rests, Chris keeps sole waiting place",
    p.length === 0 && (await h.appt("fri-0930")).status === "open"
    && s.waitlist.filter((w) => w.status === "waiting").map((w) => w.patient).join() === "Chris Novak");
  await h.ctx.close();
}
{
  const h = await freshPage(); await h.scrollLc();
  await h.label("Cancel appointment from reminder for Grace Liu");
  await h.label("Simulate offer expiry for Elena Petrova");
  await h.label("Remove Elena Petrova from waitlist");
  let p = await h.pending();
  check("S2c expiry then ex-holder leaves: Chris offer intact",
    p.length === 1 && p[0].patient === "Chris Novak" && p[0].apptId === "fri-0930");
  await h.label("Accept backfill offer for Chris Novak");
  check("S2d Chris accepts after Elena left: booked once, Mon freed, no pending",
    (await h.bookedOf("Chris Novak")).length === 1
    && (await h.appt("mon-1000")).status === "open" && (await h.pending()).length === 0);
  await h.ctx.close();
}

/* ===== S3. Accept after reset (+ injected offer on booked slot) ===== */
{
  const h = await freshPage(); await h.scrollLc();
  await h.label("Cancel appointment from reminder for Sam Rivera");
  await h.click("Reset simulated schedule"); await sleep(400);
  check("S3a accept after reset impossible: no accept buttons, Sam booked, ticket withdrawn",
    (await h.page.getByLabel(/Accept backfill offer/).count()) === 0
    && (await h.appt("fri-1100")).patient === "Sam Rivera"
    && (await h.tickets()).some((x) => x.lifecycleKind === "backfill" && /Offer withdrawn/.test(x.lifecycleState || ""))
    && !(await h.tickets()).some((x) => x.lifecycleKind === "backfill" && /Offer pending/.test(x.lifecycleState || "")));
  await h.inject(() => {
    const s = JSON.parse(localStorage.getItem("pip-lifecycle-v1"));
    s.offers.push({ id: "offer-stale-reset", apptId: "fri-1100", slotLabel: "Friday at 11:00 a.m.",
      waitId: "wait-elena", patient: "Elena Petrova", status: "pending" });
    localStorage.setItem("pip-lifecycle-v1", JSON.stringify(s));
  });
  await h.label("Accept backfill offer for Elena Petrova");
  check("S3b injected stale offer on booked slot: accept refused, Sam kept, Elena not double-booked",
    (await h.appt("fri-1100")).patient === "Sam Rivera"
    && (await h.bookedOf("Elena Petrova")).length === 1
    && (await h.pending()).length === 0
    && /no longer free/.test(await h.lcText()));
  await h.ctx.close();
}

/* ===== S4. Staff-cancel preference-mismatch + decline chain all waiters ===== */
{
  const h = await freshPage(); await h.scrollLc();
  await h.page.getByLabel("Waitlist name, synthetic").fill("Zara Ahmed");
  await h.click("Join waitlist (simulated)");
  await h.label("Mark Tom Becker Thursday at 11:30 a.m. cancelled simulated");
  let p = await h.pending();
  check("S4a staff-cancel Thu slot auto-offers Elena despite Friday-morning preference",
    p.length === 1 && p[0].patient === "Elena Petrova" && p[0].apptId === "thu-1130");
  await h.label("Decline backfill offer for Elena Petrova");
  await h.label("Decline backfill offer for Chris Novak");
  p = await h.pending();
  check("S4b decline chain reaches third waiter Zara",
    p.length === 1 && p[0].patient === "Zara Ahmed", p.map((o) => o.patient).join(","));
  await h.label("Decline backfill offer for Zara Ahmed");
  const lc = await h.lcText();
  check("S4c all declined: slot rests open, order kept #1 Elena #2 Chris #3 Zara",
    (await h.pending()).length === 0 && (await h.appt("thu-1130")).status === "open"
    && /#1 Elena Petrova/.test(lc) && /#2 Chris Novak/.test(lc) && /#3 Zara Ahmed/.test(lc));
  await h.label("Offer Thursday at 11:30 a.m. to waitlist");
  p = await h.pending();
  check("S4d staff fresh-round offer returns to head Elena, single pending",
    p.length === 1 && p[0].patient === "Elena Petrova");
  await h.label("Accept backfill offer for Elena Petrova");
  p = await h.pending();
  check("S4e Elena accepts Thu: later Fri1:30 freed to Chris, Zara still waiting, Elena one booking",
    (await h.bookedOf("Elena Petrova")).length === 1
    && p.length === 1 && p[0].patient === "Chris Novak" && p[0].apptId === "fri-1330"
    && /Zara Ahmed/.test(await h.lcText()));
  await h.ctx.close();
}

/* ===== S5. Duplicate late reports board + in-call, both orders ===== */
{
  const h = await freshPage(); await h.scrollLc();
  await h.label("Report Sam Rivera running 25 minutes late");
  await h.click("Reschedule / cancel"); await h.click("Answer the call");
  await h.click("running late"); await h.click("About 25 minutes");
  await h.click("Back to my call"); await h.scrollLc();
  let late = (await h.tickets()).filter((x) => x.caller === "Sam Rivera" && x.lifecycleKind === "late");
  check("S5a board25 then in-call25: one late ticket, needsHuman, one decision pending",
    late.length === 1 && late[0].needsHuman === true
    && (await h.summary()).board?.[6] === "1",
    `count=${late.length} states=${late.map((x) => x.lifecycleState)}`);
  await h.label("Report Sam Rivera running 8 minutes late");
  late = (await h.tickets()).filter((x) => x.caller === "Sam Rivera" && x.lifecycleKind === "late");
  check("S5b board8 updates same ticket within-grace, human flag + queue cleared",
    late.length === 1 && /Within grace/.test(late[0].lifecycleState || "")
    && late[0].needsHuman === false && (await h.summary()).board?.[6] === "0");
  await h.label("Report Sam Rivera running 25 minutes late");
  await h.label("See Sam Rivera anyway staff override");
  late = (await h.tickets()).filter((x) => x.caller === "Sam Rivera" && x.lifecycleKind === "late");
  check("S5c board25 again + override: still one ticket, checked-in-late, no orphan pending",
    late.length === 1 && !/Staff decision pending/.test(late[0].lifecycleState || "")
    && (await h.appt("fri-1100")).status === "checked-in-late"
    && (await h.summary()).board?.[6] === "0");
  await h.ctx.close();
}
{
  const h = await freshPage();
  await h.click("Reschedule / cancel"); await h.click("Answer the call");
  await h.click("running late"); await h.click("About 25 minutes");
  await h.click("Back to my call"); await h.scrollLc();
  await h.label("Report Sam Rivera running 25 minutes late");
  let late = (await h.tickets()).filter((x) => x.caller === "Sam Rivera" && x.lifecycleKind === "late");
  check("S5d in-call25 then board25: one late ticket, needsHuman",
    late.length === 1 && late[0].needsHuman === true && (await h.summary()).board?.[6] === "1",
    `count=${late.length} states=${late.map((x) => x.lifecycleState)}`);
  await h.page.evaluate(() => window.scrollTo(0, 0)); await sleep(300);
  await h.click("running late"); await h.click("About 5 minutes");
  await h.click("Back to my call"); await h.scrollLc();
  late = (await h.tickets()).filter((x) => x.caller === "Sam Rivera" && x.lifecycleKind === "late");
  const allTk = await h.tickets();
  check("S5e second in-call report (5min) updates same ticket within-grace, no duplicate",
    late.length === 1 && /Within grace/.test(late[0].lifecycleState || "")
    && late[0].needsHuman === false && (await h.summary()).board?.[6] === "0",
    `count=${late.length} states=${late.map((x) => x.lifecycleState)} all=${JSON.stringify(allTk.map((x) => [x.caller, x.lifecycleKind, x.lifecycleState, x.status]))}`);
  check("S5f second in-call report preserves caller identity + honest status",
    allTk.length === 1 && allTk[0].caller === "Sam Rivera"
    && !/staff decision/i.test(allTk[0].status || ""),
    JSON.stringify(allTk.map((x) => [x.caller, x.status, x.lifecycleState])));
  await h.ctx.close();
}

/* ===== S6. Barrier/fee both orders + rebook/waitlist after ===== */
{
  const h = await freshPage(); await h.scrollLc();
  await h.label("Request fee review for Ruth Adler");
  await h.label("Barrier Transport for Ruth Adler");
  await h.label("Rebook Ruth Adler after no-show");
  await h.label("Rebook Ruth Adler to Wednesday at 9:15 a.m.");
  const tk = (await h.tickets()).find((x) => x.caller === "Ruth Adler" && x.lifecycleKind === "no-show");
  check("S6a fee->barrier->rebook: human flag, barrier, fee words, Priya all retained",
    !!tk && tk.needsHuman === true && tk.barrier === "Transport"
    && /Fee review/.test(tk.lifecycleState || "") && /Priya/.test(tk.assignee || "")
    && (await h.appt("wed-am")).patient === "Ruth Adler",
    tk ? `${tk.assignee} ${tk.lifecycleState}` : "none");
  await h.ctx.close();
}
{
  const h = await freshPage(); await h.scrollLc();
  await h.label("Barrier Feeling unwell for Ruth Adler");
  await h.label("Request fee review for Ruth Adler");
  await h.label("Add Ruth Adler to waitlist after no-show");
  const tk = (await h.tickets()).find((x) => x.caller === "Ruth Adler");
  const s = await h.store();
  check("S6b unwell->fee->waitlist: human flag kept, barrier+fee in state, one waiter entry",
    !!tk && tk.needsHuman === true && tk.barrier === "Feeling unwell"
    && /Fee review/.test(tk.lifecycleState || "")
    && s.waitlist.filter((w) => w.patient === "Ruth Adler" && w.status === "waiting").length === 1,
    tk ? `${tk.assignee} ${tk.lifecycleState}` : "none");
  await h.ctx.close();
}
{
  const h = await freshPage(); await h.scrollLc();
  await h.label("Barrier Cost concern for Ruth Adler");
  await h.label("Request fee review for Ruth Adler");
  await h.label("Barrier Forgot for Ruth Adler");
  const tk = (await h.tickets()).find((x) => x.caller === "Ruth Adler" && x.lifecycleKind === "no-show");
  check("S6c barrier->fee->barrier-change: latest barrier, fee + human retained, no amount",
    !!tk && tk.needsHuman === true && tk.barrier === "Forgot"
    && /Fee review/.test(tk.lifecycleState || "") && !/\$\d/.test(tk.outcome || ""),
    tk ? tk.lifecycleState : "none");
  await h.ctx.close();
}

/* ===== S7. Reset with pending offer, then Sam cancels again ===== */
{
  const h = await freshPage();
  await h.click("Reschedule / cancel"); await h.click("Answer the call");
  await h.click("I need to change my appointment"); await h.click("Sam Rivera");
  await h.click("Cancel it, please"); await h.click("Yes, cancel it");
  try { await h.click("No callback needed"); } catch {}
  await h.click("Thank you!"); await sleep(600); await h.scrollLc();
  check("S7a setup Sam call-cancel offers Elena Fri11",
    (await h.pending()).some((o) => o.patient === "Elena Petrova" && o.apptId === "fri-1100"));
  await h.click("Reset simulated schedule"); await sleep(400);
  await h.label("Cancel appointment from reminder for Sam Rivera");
  const p = await h.pending(); const tk = await h.tickets();
  check("S7b post-reset Sam reminder-cancel: exactly one new pending offer, old withdrawn",
    p.length === 1 && p[0].patient === "Elena Petrova" && p[0].apptId === "fri-1100"
    && tk.filter((x) => x.lifecycleKind === "backfill" && /Offer pending/.test(x.lifecycleState || "")).length === 1
    && tk.some((x) => x.lifecycleKind === "backfill" && /Offer withdrawn/.test(x.lifecycleState || "")),
    `pending=${p.length}`);
  await h.label("Accept backfill offer for Elena Petrova");
  const p2 = await h.pending();
  check("S7c Elena accepts post-reset offer once; Fri1:30 chains to Chris",
    (await h.bookedOf("Elena Petrova")).length === 1
    && p2.length === 1 && p2[0].patient === "Chris Novak" && p2[0].apptId === "fri-1330");
  await h.ctx.close();
}

/* ===== S8. Stale reminder counts after answering ===== */
{
  const h = await freshPage(); await h.scrollLc();
  await h.label("Confirm reminder for Nadia Hassan");
  let sum = await h.summary();
  check("S8a after Nadia confirm: 2 reminders pending board=CC",
    sum.board?.[4] === "2" && sum.cc?.[4] === "2", `board=${sum.board} cc=${sum.cc}`);
  await h.label("Queue simulated reminder for Tom Becker Thursday at 11:30 a.m.");
  await h.label("Mark Tom Becker Thursday at 11:30 a.m. cancelled simulated");
  sum = await h.summary();
  check("S8b Tom reminder goes stale on staff-cancel: still 2 actionable (Grace+Sam) board=CC",
    sum.board?.[4] === "2" && sum.cc?.[4] === "2"
    && /appointment already changed — no action needed/.test(await h.lcText()),
    `board=${sum.board} cc=${sum.cc}`);
  await h.label("Cancel appointment from reminder for Grace Liu");
  sum = await h.summary();
  check("S8c after Grace cancel answered: 1 pending (Sam) board=CC, Chris offered Fri9:30",
    sum.board?.[4] === "1" && sum.cc?.[4] === "1"
    && (await h.pending()).some((o) => o.patient === "Chris Novak" && o.apptId === "fri-0930"),
    `board=${sum.board} cc=${sum.cc}`);
  await h.label("Confirm reminder for Sam Rivera");
  sum = await h.summary();
  check("S8d after Sam confirm: 0 reminders pending board=CC",
    sum.board?.[4] === "0" && sum.cc?.[4] === "0", `board=${sum.board} cc=${sum.cc}`);
  await h.ctx.close();
}

/* ===== S9. Legacy double-offer guard variants (E6 judgement) ===== */
{
  const h = await freshPage(); await h.scrollLc();
  await h.label("Cancel appointment from reminder for Grace Liu");
  await h.inject(() => {
    const s = JSON.parse(localStorage.getItem("pip-lifecycle-v1"));
    const fri = s.appointments.find((x) => x.id === "fri-1100");
    fri.patient = null; fri.status = "open";
    s.offers.push({ id: "offer-legacy2", apptId: "fri-1100", slotLabel: fri.slotLabel,
      waitId: "wait-elena", patient: "Elena Petrova", status: "pending" });
    localStorage.setItem("pip-lifecycle-v1", JSON.stringify(s));
  });
  check("S9a legacy setup Elena holds 2 pending (injected)",
    (await h.pending()).filter((o) => o.patient === "Elena Petrova").length === 2);
  await h.page.getByLabel("Accept backfill offer for Elena Petrova").nth(1).click(); await sleep(500);
  const p = await h.pending();
  check("S9b accepting SECOND legacy offer: Elena one booking, single Chris pending, other slot open",
    (await h.bookedOf("Elena Petrova")).length === 1
    && (await h.appt("fri-1100")).patient === "Elena Petrova"
    && (await h.appt("fri-0930")).status === "open"
    && p.length === 1 && p[0].patient === "Chris Novak",
    `elena=${(await h.bookedOf("Elena Petrova")).map((a) => a.slotLabel)} pending=${p.map((o) => `${o.patient}:${o.apptId}`)}`);
  await h.ctx.close();
}
{
  const h = await freshPage(); await h.scrollLc();
  await h.label("Cancel appointment from reminder for Grace Liu");
  await h.inject(() => {
    const s = JSON.parse(localStorage.getItem("pip-lifecycle-v1"));
    s.waitlist.find((w) => w.id === "wait-elena").status = "left";
    localStorage.setItem("pip-lifecycle-v1", JSON.stringify(s));
  });
  await h.label("Accept backfill offer for Elena Petrova");
  const p = await h.pending();
  check("S9c accept with entry already left (legacy): refused, passes Chris, Elena unbooked into slot",
    (await h.appt("fri-0930")).patient !== "Elena Petrova"
    && p.length === 1 && p[0].patient === "Chris Novak"
    && /no longer waiting|already booked/.test(await h.lcText()));
  await h.ctx.close();
}
{
  const h = await freshPage(); await h.scrollLc();
  await h.label("Cancel appointment from reminder for Grace Liu");
  await h.label("Accept backfill offer for Elena Petrova");
  await h.inject(() => {
    const s = JSON.parse(localStorage.getItem("pip-lifecycle-v1"));
    const fri = s.appointments.find((x) => x.id === "fri-1100");
    fri.patient = null; fri.status = "open";
    s.waitlist.push({ id: "wait-elena-dup", patient: "Elena Petrova", preference: "earliest",
      laterLabel: null, laterApptId: null, seq: 99, status: "waiting" });
    s.offers.push({ id: "offer-legacy3", apptId: "fri-1100", slotLabel: fri.slotLabel,
      waitId: "wait-elena-dup", patient: "Elena Petrova", status: "pending" });
    localStorage.setItem("pip-lifecycle-v1", JSON.stringify(s));
  });
  await h.label("Accept backfill offer for Elena Petrova");
  const p = await h.pending();
  check("S9d duplicate-entry second accept after already booked: refused, one booking, Chris single pending",
    (await h.bookedOf("Elena Petrova")).length === 1
    && (await h.appt("fri-1100")).patient !== "Elena Petrova"
    && (await h.appt("fri-1100")).status === "open"
    && p.length === 1 && p[0].patient === "Chris Novak",
    `elena=${(await h.bookedOf("Elena Petrova")).map((a) => a.slotLabel)} pending=${p.map((o) => `${o.patient}:${o.apptId}`)}`);
  await h.ctx.close();
}

/* ===== S10. Second overlay action after beyond-grace late ===== */
{
  const h = await freshPage();
  await h.click("Reschedule / cancel"); await h.click("Answer the call");
  await h.click("running late"); await h.click("About 25 minutes");
  await h.click("Back to my call");
  await h.click("Confirm my appointment"); await h.click("Yes, I'll be there");
  await h.scrollLc();
  const tk = await h.tickets(); const sum = await h.summary();
  check("S10a confirm after late25: staff decision not lost from queue",
    sum.board?.[6] === "1" && tk.some((x) => x.lifecycleKind === "late"
      && /Staff decision pending/.test(x.lifecycleState || "") && x.needsHuman),
    `summary=${sum.board} tickets=${JSON.stringify(tk.map((x) => [x.caller, x.lifecycleKind, x.lifecycleState, x.status, x.needsHuman]))}`);
  check("S10b confirm after late25: caller identity preserved",
    tk.every((x) => x.caller === "Sam Rivera"),
    JSON.stringify(tk.map((x) => x.caller)));
  await h.ctx.close();
}

check("Z zero app console errors (all contexts)", consoleErrors.length === 0,
  consoleErrors.slice(0, 5).join(" | "));
await browser.close();
const passed = results.filter((r) => r.ok).length;
console.log(`\n${passed}/${results.length} passed`);
process.exit(passed === results.length ? 0 : 1);
