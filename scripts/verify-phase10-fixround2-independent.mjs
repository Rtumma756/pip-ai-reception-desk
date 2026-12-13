// Phase 10 fix-round-2 (T12 updated for Phase 11 G1 withdrawal — see T12 comment) INDEPENDENT re-QA fresh-sequence probe.
// Triple overlay actions, overlay -> main-flow completion, Maya/Jordan
// mid-flow overlay then booking finish, staff decision mid-call then
// second overlay, reload mid-sequence, two-tab overlay actions.
// Invariants asserted at every step: filed lifecycle tickets never
// caller "—", board summary = Command Center = ticket states
// (late-pending queue), ids unique, no duplicate lifecycle ticket per
// caller+state-class, needsHuman preserved where state demands it.
// Headless, stubbed SpeechRecognition, external routes aborted.
// Run: node scripts/verify-phase10-fixround2-independent.mjs [baseUrl]
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3203";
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
    top: async () => { await page.evaluate(() => window.scrollTo(0, 0)); await sleep(250); },
    appt: async (id) => (await h.store()).appointments.find((a) => a.id === id),
    pendingOffers: async () => (await h.store()).offers.filter((o) => o.status === "pending"),
    summary: async () => {
      const lc = await h.lcText(); const t = await h.text();
      const b = lc.match(/(\d+) booked · (\d+) open · (\d+) waiting · (\d+) offers? pending · (\d+) reminders? pending · (\d+) no-shows? to follow up · (\d+) late decisions? pending/);
      const cc = t.match(/Shared schedule board: (\d+) booked · (\d+) open · (\d+) on\s*the waitlist · (\d+) backfill offers? pending · (\d+) simulated reminders? awaiting a\s*response · (\d+) no-shows? awaiting\s*follow-up · (\d+) late-arrival\s*decisions? pending/);
      return { board: b?.slice(1), cc: cc?.slice(1) };
    },
    sam: async () => { await h.click("Reschedule / cancel"); await h.click("Answer the call"); },
    late: async (mins) => { await h.click("running late"); await h.click(`About ${mins} minutes`); await h.click("Back to my call"); },
    confirm: async () => { await h.click("Confirm my appointment"); await h.click("Yes, I'll be there"); await h.click("Back to my call"); },
    change: async () => { await h.click("Confirm my appointment"); await h.click("I need to change it"); await h.click("Back to my call"); },
    finishThanks: async () => {
      try { await h.click("No callback needed"); } catch {}
      await h.click("Thank you!"); await sleep(600);
    },
  };
  return h;
}

const dump = (tk) => JSON.stringify(tk.map((x) => [x.caller, x.lifecycleKind, x.lifecycleState, x.status, x.needsHuman]));
const pendLate = (tk, c) => tk.filter((x) => x.caller === c && x.lifecycleKind === "late" && /Staff decision pending/.test(x.lifecycleState || ""));
const withinLate = (tk, c) => tk.filter((x) => x.caller === c && x.lifecycleKind === "late" && /Within grace/.test(x.lifecycleState || ""));
const confirmed = (tk, c) => tk.filter((x) => x.caller === c && /Confirmed on the call/.test(x.lifecycleState || ""));
const changeReq = (tk, c) => tk.filter((x) => x.caller === c && /Change requested/.test(x.lifecycleState || ""));

// Per-step invariants. Returns list of violations (empty = clean).
async function invariants(h) {
  const tk = await h.tickets(); const sum = await h.summary(); const v = [];
  const filed = tk.filter((x) => x.lifecycleKind);
  if (filed.some((x) => !x.caller || x.caller === "—")) v.push(`filed caller —: ${dump(filed)}`);
  if (new Set(tk.map((x) => x.id)).size !== tk.length) v.push("duplicate ticket ids");
  const pendAll = tk.filter((x) => x.lifecycleKind === "late" && /Staff decision pending/.test(x.lifecycleState || ""));
  if (!sum.board) v.push("no board summary");
  else if (Number(sum.board[6]) !== pendAll.length) v.push(`queue ${sum.board[6]} != pending late tickets ${pendAll.length}`);
  if (sum.board && sum.cc && sum.board.join() !== sum.cc.join()) v.push(`board ${sum.board} != CC ${sum.cc}`);
  if (pendAll.some((x) => x.needsHuman !== true)) v.push("pending late without needsHuman");
  if (tk.filter((x) => /Change requested/.test(x.lifecycleState || "")).some((x) => x.needsHuman !== true))
    v.push("change-requested without needsHuman");
  for (const c of [...new Set(filed.map((x) => x.caller))]) {
    if (pendLate(tk, c).length > 1) v.push(`dup pending-late ${c}`);
    if (withinLate(tk, c).length > 1) v.push(`dup within-late ${c}`);
    if (pendLate(tk, c).length && withinLate(tk, c).length) v.push(`both late states ${c}`);
    if (confirmed(tk, c).length > 1) v.push(`dup confirmed ${c}`);
    if (changeReq(tk, c).length > 1) v.push(`dup change ${c}`);
  }
  return v;
}
const inv = async (h, name) => {
  const v = await invariants(h);
  check(name, v.length === 0, v.join(" | "));
  return v.length === 0;
};

/* T1 triple late25 -> confirm -> late5, then late25 again */
{
  const h = await freshPage(); await h.sam();
  await h.late(25); await inv(h, "T1a inv after late25");
  await h.confirm(); await inv(h, "T1b inv after confirm");
  await h.late(5);
  let tk = await h.tickets();
  check("T1c late25->confirm->late5: within + confirmed, queue 0, 2 tickets caller Sam",
    tk.length === 2 && withinLate(tk, "Sam Rivera").length === 1 && confirmed(tk, "Sam Rivera").length === 1
    && tk.every((x) => x.caller === "Sam Rivera"), dump(tk));
  await inv(h, "T1d inv after late5");
  await h.late(25); tk = await h.tickets();
  check("T1e 4th action late25: decision re-queued, confirm kept, still 2 tickets",
    tk.length === 2 && pendLate(tk, "Sam Rivera").length === 1 && confirmed(tk, "Sam Rivera").length === 1, dump(tk));
  await inv(h, "T1f inv after re-late25");
  await h.ctx.close();
}

/* T2 triple confirm -> change -> late25 */
{
  const h = await freshPage(); await h.sam();
  await h.confirm(); await inv(h, "T2a inv after confirm");
  await h.change(); await inv(h, "T2b inv after change");
  await h.late(25);
  const tk = await h.tickets();
  check("T2c confirm->change->late25: all three kept, change+late needsHuman, caller Sam",
    confirmed(tk, "Sam Rivera").length === 1 && changeReq(tk, "Sam Rivera").length === 1
    && pendLate(tk, "Sam Rivera").length === 1
    && changeReq(tk, "Sam Rivera")[0].needsHuman === true && pendLate(tk, "Sam Rivera")[0].needsHuman === true
    && tk.every((x) => x.caller === "Sam Rivera"), dump(tk));
  await inv(h, "T2d inv after late25");
  await h.ctx.close();
}

/* T3 overlay late25 then complete main call: Sam cancels */
{
  const h = await freshPage(); await h.sam();
  await h.late(25); await inv(h, "T3a inv after late25");
  await h.click("I need to change my appointment"); await h.click("Sam Rivera");
  await h.click("Cancel it, please"); await h.click("Yes, cancel it");
  await h.finishThanks(); await h.scrollLc();
  const tk = await h.tickets(); const offers = await h.pendingOffers();
  check("T3b late25->main cancel: Fri11 freed + Elena offer, caller intact, no dup lifecycle",
    (await h.appt("fri-1100")).status === "open"
    && offers.some((o) => o.patient === "Elena Petrova" && o.apptId === "fri-1100")
    && tk.filter((x) => x.lifecycleKind).every((x) => x.caller !== "—"), dump(tk));
  console.log(`  note T3 late ticket after cancel: ${JSON.stringify(tk.filter((x) => x.lifecycleKind === "late").map((x) => [x.caller, x.lifecycleState, x.status, x.needsHuman]))}`);
  await inv(h, "T3c inv after main cancel (queue = ticket states)");
  await h.ctx.close();
}

/* T4 overlay late5 then complete main call: Sam moves */
{
  const h = await freshPage(); await h.sam();
  await h.late(5); await inv(h, "T4a inv after late5");
  await h.click("I need to change my appointment"); await h.click("Sam Rivera");
  await h.click("Move it to Thursday morning"); await h.click("Yes, that's perfect");
  await h.finishThanks(); await h.scrollLc();
  const tk = await h.tickets(); const offers = await h.pendingOffers();
  const s = await h.store();
  check("T4b late5->main move: Fri11 offered Elena, Sam rebooked, within ticket caller intact",
    offers.some((o) => o.patient === "Elena Petrova" && o.apptId === "fri-1100")
    && s.appointments.some((a) => a.patient === "Sam Rivera" && a.id !== "fri-1100")
    && withinLate(tk, "Sam Rivera").length === 1, dump(tk));
  await inv(h, "T4c inv after main move");
  await h.ctx.close();
}

/* T5 overlay confirm+change then main cancel */
{
  const h = await freshPage(); await h.sam();
  await h.confirm(); await h.change(); await inv(h, "T5a inv after confirm+change");
  await h.click("I need to change my appointment"); await h.click("Sam Rivera");
  await h.click("Cancel it, please"); await h.click("Yes, cancel it");
  await h.finishThanks(); await h.scrollLc();
  const tk = await h.tickets();
  check("T5b confirm+change->main cancel: both overlay tickets survive call finish, offer filed",
    confirmed(tk, "Sam Rivera").length === 1 && changeReq(tk, "Sam Rivera").length === 1
    && changeReq(tk, "Sam Rivera")[0].needsHuman === true
    && (await h.pendingOffers()).some((o) => o.patient === "Elena Petrova" && o.apptId === "fri-1100"), dump(tk));
  await inv(h, "T5c inv after main cancel");
  await h.ctx.close();
}

/* T6 Maya overlay mid-flow then finish booking */
{
  const h = await freshPage();
  await h.click("Missed appointment"); await h.click("Answer the call");
  await h.late(25); await inv(h, "T6a inv after Maya late25 pre-booking");
  await h.click("I missed my appointment"); await h.click("Maya Patel"); await h.click("It ends in 2");
  await h.click("Thursday morning works"); await h.click("Yes, that's perfect");
  await h.finishThanks(); await h.scrollLc();
  const tk = await h.tickets();
  check("T6b Maya late25->booking finish: booked Thu-am, decision queued caller Maya",
    (await h.appt("thu-am")).patient === "Maya Patel" && pendLate(tk, "Maya Patel").length === 1
    && pendLate(tk, "Maya Patel")[0].needsHuman === true, dump(tk));
  await inv(h, "T6c inv after Maya booking");
  await h.ctx.close();
}

/* T7 Jordan overlay (change->late5) after slot choice, then finish booking */
{
  const h = await freshPage();
  await h.click("New-patient booking"); await h.click("Answer the call");
  await h.click("I'd like to book a first visit"); await h.click("Jordan Lee");
  await h.click("A check-up — Thursday morning");
  await h.change(); await inv(h, "T7a inv after Jordan change");
  await h.late(5); await inv(h, "T7b inv after Jordan late5");
  await h.click("Yes, that's perfect");
  await h.finishThanks(); await h.scrollLc();
  const tk = await h.tickets(); const s = await h.store();
  check("T7c Jordan change+late5->booking finish: booked, change needsHuman + within survive finish",
    s.appointments.some((a) => a.patient === "Jordan Lee")
    && changeReq(tk, "Jordan Lee").length === 1 && changeReq(tk, "Jordan Lee")[0].needsHuman === true
    && withinLate(tk, "Jordan Lee").length === 1, dump(tk));
  await inv(h, "T7d inv after Jordan booking");
  await h.ctx.close();
}

/* T8 staff decision while caller still in call, then second overlay */
{
  const h = await freshPage(); await h.sam();
  await h.late(25); await h.scrollLc();
  await h.label("See Sam Rivera anyway staff override");
  await inv(h, "T8a inv after mid-call staff override");
  await h.top(); await h.confirm();
  let tk = await h.tickets();
  // Resolved override state is superseded on the call ticket by the
  // confirm, but timeline + appointment override note must retain it.
  check("T8b override->confirm mid-call: queue 0, confirm kept, override in timeline+appt note",
    confirmed(tk, "Sam Rivera").length === 1 && pendLate(tk, "Sam Rivera").length === 0
    && tk.some((x) => (x.timeline || []).some((e) => e.type === "late-decision")
      && (x.timeline || []).some((e) => e.type === "appointment-confirmed"))
    && (await h.appt("fri-1100")).status === "checked-in-late"
    && /staff override/.test((await h.appt("fri-1100")).note || ""), dump(tk));
  await h.late(25); tk = await h.tickets();
  check("T8c then late25 again: fresh decision queued, confirm kept",
    pendLate(tk, "Sam Rivera").length === 1 && confirmed(tk, "Sam Rivera").length === 1, dump(tk));
  await inv(h, "T8d inv after re-late");
  await h.ctx.close();
}
{
  // staff rebook decision mid-call, then confirm overlay
  const h = await freshPage(); await h.sam();
  await h.late(25); await h.scrollLc();
  await h.label("Rebook Sam Rivera after late arrival");
  await inv(h, "T8e inv after mid-call staff rebook");
  await h.top(); await h.confirm();
  const tk = await h.tickets();
  check("T8f rebook->confirm mid-call: no pending decision, confirm kept, Elena offer filed",
    pendLate(tk, "Sam Rivera").length === 0 && confirmed(tk, "Sam Rivera").length === 1
    && tk.filter((x) => x.lifecycleKind).every((x) => x.caller && x.caller !== "—")
    && (await h.pendingOffers()).some((o) => o.patient === "Elena Petrova" && o.apptId === "fri-1100"), dump(tk));
  await inv(h, "T8g inv after confirm");
  await h.ctx.close();
}

/* T9 reload persistence mid-sequence */
{
  const h = await freshPage(); await h.sam();
  await h.late(25); await h.confirm();
  const before = (await h.tickets()).length;
  await h.page.reload({ waitUntil: "domcontentloaded" }); await sleep(1000);
  try { await h.page.getByRole("button", { name: /Skip tour/ }).first().click({ timeout: 1200 }); await sleep(300); } catch {}
  let tk = await h.tickets();
  check("T9a reload after late25+confirm: both tickets persist, queue 1",
    tk.length === before && pendLate(tk, "Sam Rivera").length === 1 && confirmed(tk, "Sam Rivera").length === 1, dump(tk));
  await inv(h, "T9b inv after reload");
  await h.top(); await h.sam(); await h.late(5);
  tk = await h.tickets();
  check("T9c new call late5 after reload: same late ticket within, confirm kept, no dup",
    withinLate(tk, "Sam Rivera").length === 1 && confirmed(tk, "Sam Rivera").length === 1
    && tk.filter((x) => x.caller === "Sam Rivera" && x.lifecycleKind === "late").length === 1, dump(tk));
  await inv(h, "T9d inv after post-reload late5");
  await h.ctx.close();
}

/* T10 two-tab overlay actions */
{
  const h = await freshPage(); await h.sam();
  await h.late(25); await inv(h, "T10a inv tab1 after late25");
  const page2 = await h.ctx.newPage();
  page2.on("console", (m) => { if (m.type() === "error" && !m.text().startsWith("Failed to load resource")) consoleErrors.push("tab2: " + m.text()); });
  page2.on("pageerror", (e) => consoleErrors.push("tab2 pageerror: " + e.message));
  await page2.route("**/*", (r) => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
  await page2.goto(BASE + "/", { waitUntil: "domcontentloaded" }); await sleep(1000);
  try { await page2.getByRole("button", { name: /Skip tour/ }).first().click({ timeout: 1200 }); await sleep(300); } catch {}
  const click2 = async (name) => { await page2.getByRole("button", { name, exact: false }).first().click(); await sleep(450); };
  await click2("Reschedule / cancel"); await click2("Answer the call");
  await click2("Confirm my appointment"); await click2("Yes, I'll be there"); await click2("Back to my call");
  await sleep(800);
  let tk = await h.tickets();
  check("T10b tab2 confirm syncs to tab1: decision still queued + confirm present, caller Sam",
    pendLate(tk, "Sam Rivera").length === 1 && confirmed(tk, "Sam Rivera").length === 1
    && tk.filter((x) => x.lifecycleKind).every((x) => x.caller === "Sam Rivera"), dump(tk));
  await inv(h, "T10c inv tab1 after tab2 confirm");
  // tab1 second overlay after tab2 action
  await h.top(); await h.late(5); await sleep(800);
  tk = await h.tickets();
  const tk2 = await page2.evaluate(() => window.__pipTickets());
  check("T10d tab1 late5 after tab2 confirm: within + confirm in both tabs, no dup late",
    withinLate(tk, "Sam Rivera").length === 1 && confirmed(tk, "Sam Rivera").length === 1
    && withinLate(tk2, "Sam Rivera").length === 1 && confirmed(tk2, "Sam Rivera").length === 1
    && tk.filter((x) => x.lifecycleKind === "late").length === 1, `tab1=${dump(tk)} tab2=${dump(tk2)}`);
  await inv(h, "T10e inv tab1 final");
  await page2.close();
  await h.ctx.close();
}

/* T11 downloads + overflow after triple overlay */
{
  const h = await freshPage(); await h.sam();
  await h.late(25); await h.confirm(); await h.change(); await h.scrollLc();
  const csv = await h.page.evaluate(() => window.__pipExportCsv());
  const json = JSON.parse(await h.page.evaluate(() => window.__pipExportJson()));
  check("T11a CSV/JSON after triple: Sam rows, lateMinutes 25, no caller — lifecycle row",
    /Sam Rivera/.test(csv) && /,25(\r?\n|,)/.test(csv)
    && json.some((x) => x.caller === "Sam Rivera" && x.lateMinutes === 25)
    && json.filter((x) => x.lifecycleKind).every((x) => x.caller && x.caller !== "—"));
  for (const [label, ext] of [["CSV", ".csv"], ["JSON", ".json"]]) {
    const btn = h.page.getByRole("button", { name: new RegExp("Download " + label) }).first();
    const [dl] = await Promise.all([h.page.waitForEvent("download", { timeout: 8000 }).catch(() => null), btn.click()]);
    let content = "";
    if (dl) { const p = await dl.path(); if (p) content = fs.readFileSync(p, "utf8"); }
    check(`T11b ${label} real download has Sam late row`, !!dl && dl.suggestedFilename().endsWith(ext) && /Sam Rivera/.test(content),
      dl?.suggestedFilename() || "none");
  }
  for (const w of [390, 834, 1440]) {
    await h.page.setViewportSize({ width: w, height: 900 }); await sleep(450);
    const ov = await h.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(`T11c ${w}px zero overflow after triple overlay`, ov <= 0, `overflow=${ov}`);
  }
  await inv(h, "T11d inv final");
  await h.ctx.close();
}

/* T12 (Phase 11 G1 update): stale late decision after main-flow cancel
   is WITHDRAWN — the staff-override button no longer exists, by design.
   Legitimate behaviour change: Phase 11 spec §9 requires withdrawal. */
{
  const h = await freshPage(); await h.sam();
  await h.late(25);
  await h.click("I need to change my appointment"); await h.click("Sam Rivera");
  await h.click("Cancel it, please"); await h.click("Yes, cancel it");
  await h.finishThanks(); await h.scrollLc();
  const tk0 = await h.tickets();
  const late0 = tk0.find((x) => x.lifecycleKind === "late" && x.caller === "Sam Rivera");
  check("T12 G1 late decision withdrawn on main-flow cancel, no override button",
    pendLate(tk0, "Sam Rivera").length === 0
    && !!late0 && /Late decision withdrawn — appointment cancelled/.test(late0.lifecycleState)
    && late0.needsHuman === false
    && late0.timeline.some((e) => e.type === "late-decision-withdrawn")
    && (await h.page.getByLabel("See Sam Rivera anyway staff override").count()) === 0,
    late0 ? late0.lifecycleState : "no late ticket");
  await h.label("Accept backfill offer for Elena Petrova");
  const s = await h.store(); const tk = await h.tickets();
  check("T12b Elena booking undisturbed, Sam not resurrected, queue cleared",
    (await h.appt("fri-1100")).patient === "Elena Petrova"
    && !s.appointments.some((a) => a.patient === "Sam Rivera")
    && pendLate(tk, "Sam Rivera").length === 0, dump(tk));
  await inv(h, "T12c inv final");
  await h.ctx.close();
}

check("Z zero app console errors (all contexts)", consoleErrors.length === 0, consoleErrors.slice(0, 5).join(" | "));
await browser.close();
const passed = results.filter((r) => r.ok).length;
console.log(`\n${passed}/${results.length} passed`);
process.exit(passed === results.length ? 0 : 1);
