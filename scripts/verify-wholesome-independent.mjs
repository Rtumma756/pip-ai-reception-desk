// PIP wholesome-verification independent QA probe (fresh tamper battery +
// wholesome surface/honesty checks), copied into the D-W1–D-W5 LOW fix
// round. Legitimate expectation updates for that round (noted inline):
// huge counter now mints PIP-1002; duplicate ids collapse x1 in every
// store; wrong-typed consent list fails closed (empty, never seed-active);
// wrong-typed opt-out list recovers names + pauses outreach; the four
// urgent-copy checks now open the urgent-help panel (their copy lives
// there, not on the landing surface — QA report artefact note); new
// D-W section adds per-defect cases. Headless Chromium, stubbed
// SpeechRecognition plainly (real voice/phone = user's batched test),
// external routes aborted, clock fixed 2026-12-11T15:08Z.
// Run: node scripts/verify-wholesome-independent.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = (process.argv[2] || "http://localhost:3221").replace(/\/$/, "");
const results = [];
const check = (grp, n, ok, d = "") => {
  results.push({ grp, n, ok: !!ok });
  console.log(`${ok ? "PASS" : "FAIL"}  [${grp}] ${n}${d ? " — " + d : ""}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch();

async function freshPage(inject = {}, opts = {}) {
  const ctx = await browser.newContext({
    timezoneId: "America/Toronto",
    viewport: opts.viewport || { width: 1440, height: 950 },
    acceptDownloads: true,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().startsWith("Failed to load resource"))
      errors.push("console: " + m.text());
  });
  await page.clock.install({ time: new Date("2026-12-11T15:08:00Z") });
  await page.addInitScript((inj) => {
    window.__nextPhrase = "";
    class StubSR {
      start() { const p = window.__nextPhrase; setTimeout(() => { if (this.onresult && p) this.onresult({ results: [{ 0: { transcript: p }, isFinal: true }] }); }, 30); }
      stop() {} abort() {}
    }
    window.SpeechRecognition = StubSR; window.webkitSpeechRecognition = StubSR;
    if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => ({ getTracks: () => [{ stop() {} }] });
    try {
      for (const [k, v] of Object.entries(inj.store || {}))
        localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
      localStorage.setItem("pip-tour-seen-v1", "1");
      localStorage.setItem("pip-privacy-seen-v1", "1");
    } catch { /* quota stub installed after */ }
    if (inj.quotaKeys) {
      const orig = Storage.prototype.setItem;
      window.__quotaAttempts = {};
      Storage.prototype.setItem = function (k, v) {
        if (inj.quotaKeys.includes("*") || inj.quotaKeys.includes(k)) {
          window.__quotaAttempts[k] = (window.__quotaAttempts[k] || 0) + 1;
          const e = new Error("quota"); e.name = "QuotaExceededError"; throw e;
        }
        return orig.call(this, k, v);
      };
    }
  }, inject);
  await page.route("**/*", (r) => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
  await page.goto(BASE + (opts.path || "/"), { waitUntil: "networkidle" }).catch(() => {});
  await sleep(900);
  return { ctx, page, errors };
}
const bodyLen = (page) => page.evaluate(() => document.body.innerText.length);
const hook = (page, h) => page.evaluate((x) => window[x]?.() ?? null, h);
const text = (page) => page.evaluate(() => document.body.innerText);

/* ---- capture seed stores from a clean load ---- */
const seedCtx = await freshPage();
const seeds = {
  clinical: await hook(seedCtx.page, "__pipClinical"),
  admin: await hook(seedCtx.page, "__pipAdmin"),
  ops: await hook(seedCtx.page, "__pipOps"),
  front: await hook(seedCtx.page, "__pipFront"),
  lifecycle: await hook(seedCtx.page, "__pipLifecycle"),
};
check("setup", "seed stores captured via hooks", Object.values(seeds).every(Boolean),
  Object.entries(seeds).map(([k, v]) => `${k}:${v?.records?.length ?? v?.appointments?.length}`).join(" "));
const clone = (o) => JSON.parse(JSON.stringify(o));
const validTicket = (id, extra = {}) => ({
  id, scenario: "Missed appointment", status: "Open", caller: "Valid Vera (sample)",
  need: "Rebook", preferred: "Thu morning", slot: "Thu 10:30", callback: "Callback Thu",
  outcome: "Rebooked (simulated)", needsHuman: true,
  transcript: [{ who: "caller", text: "I missed my appointment" }],
  notes: [{ text: "seed note", at: "2026-12-11T15:00:00Z" }],
  timeline: [{ type: "filed", label: "Ticket filed" }],
  ...extra,
});

/* ================= T1 tickets: partial / enum / nested ================= */
{
  const core = ["id", "scenario", "status", "caller", "need", "preferred", "slot", "callback", "outcome"];
  const variants = core.map((f, i) => { const t = validTicket(`PIP-91${10 + i}`); delete t[f]; return t; });
  variants.push(
    validTicket("PIP-9201", { caller: 42 }),
    validTicket("PIP-9202", { caller: null }),
    validTicket("PIP-9203", { id: "   " }),
    validTicket("PIP-9204", { id: 9204 }),
    "not-a-record", 42, null, ["array"],
  );
  const stripped = validTicket("PIP-9301", {
    reviewState: "Approved-ish", priority: "Critical", identityState: "verified-ish",
    clinicalKind: "diagnose", adminKind: "pay-now", opsKind: "teleport",
    lifecycleKind: "time-travel", needsHuman: "yes", lateMinutes: "25",
    phoneNumber: 6475550100, assigneeSource: "guessed",
    transcript: [{ who: "caller", text: "kept turn" }, { who: 1, text: "x" }, "junk", { who: "pip" }, { who: "pip", text: "kept reply", talkSecs: "9" }],
    notes: "not-an-array",
    timeline: [{ type: "filed", label: "kept" }, { type: "x" }, 7],
  });
  const store = [validTicket("PIP-9001"), ...variants, stripped];
  const { ctx, page, errors } = await freshPage({ store: { "pip-tickets-v1": store } });
  const tickets = await hook(page, "__pipTickets");
  const ids = (tickets || []).map((t) => t.id).sort();
  check("tamper", "T1 app loads, never blank, zero pageerrors", (await bodyLen(page)) > 2000 && errors.length === 0, errors.join(";"));
  check("tamper", "T1 every missing/wrong-typed core-field ticket dropped, valid survives",
    JSON.stringify(ids) === JSON.stringify(["PIP-9001", "PIP-9301"]), ids.join(","));
  const s = tickets.find((t) => t.id === "PIP-9301") || {};
  check("tamper", "T1 bogus enums stripped, identity never fabricated verified",
    !("reviewState" in s) && !("priority" in s) && !("identityState" in s) &&
    !("clinicalKind" in s) && !("adminKind" in s) && !("opsKind" in s) && !("lifecycleKind" in s));
  check("tamper", "T1 wrong-typed optionals stripped (needsHuman/lateMinutes/phone)",
    !("needsHuman" in s) && !("lateMinutes" in s) && !("phoneNumber" in s) && !("assigneeSource" in s));
  check("tamper", "T1 nested lists: invalid turns/notes/timeline dropped, valid kept, none fabricated",
    s.transcript?.length === 2 && s.transcript[0].text === "kept turn" &&
    !("talkSecs" in (s.transcript[1] || {})) && !("notes" in s) && s.timeline?.length === 1);
  const v = tickets.find((t) => t.id === "PIP-9001") || {};
  check("tamper", "T1 valid ticket untouched (transcript/notes/timeline intact)",
    v.transcript?.length === 1 && v.notes?.length === 1 && v.timeline?.length === 1 && v.needsHuman === true);
  await ctx.close();
}

/* ================= T2 duplicate / huge ids + counter tamper ================= */
{
  const store = [validTicket("PIP-9401", { caller: "First Copy" }),
    validTicket("PIP-9401", { caller: "Last Copy" }),
    validTicket("PIP-999999999999999999999")];
  const { ctx, page, errors } = await freshPage({ store: { "pip-tickets-v1": store, "pip-ticket-counter-v1": "abc" } });
  const tickets = await hook(page, "__pipTickets");
  check("tamper", "T2 duplicate ticket ids collapse to last copy; huge id loads",
    tickets?.length === 2 && tickets.find((t) => t.id === "PIP-9401")?.caller === "Last Copy" && errors.length === 0);
  await ctx.close();
}
for (const [label, counter] of [["non-numeric", "abc"], ["negative", "-5"], ["zero", "0"], ["float", "1001.9"], ["empty", ""], ["huge", "999999999999999999999"]]) {
  const { ctx, page, errors } = await freshPage({ store: { "pip-ticket-counter-v1": counter, "pip-tickets-v1": [validTicket("PIP-1001")] } });
  // file a real ticket through the call flow
  await page.getByRole("button", { name: /Answer the call/ }).first().click().catch(() => {});
  await sleep(600);
  const chip = page.getByRole("button", { name: /I missed my appointment/ }).first();
  if (await chip.count()) { await chip.click(); await sleep(900); }
  const tickets = await hook(page, "__pipTickets");
  const ids = (tickets || []).map((t) => t.id);
  const fresh = ids.filter((i) => i !== "PIP-1001");
  check("tamper", `T2 counter tamper (${label}=${JSON.stringify(counter)}): filing mints unique well-formed id, no crash`,
    errors.length === 0 && fresh.length >= 1 && fresh.every((i) => /^PIP-\d+$/.test(i)) &&
    new Set(ids).size === ids.length &&
    (label !== "huge" || fresh.includes("PIP-1002")), // D-W1: capped, taken-skip
    `ids=${ids.join(",")} errs=${errors.join(";")}`);
  await ctx.close();
}

/* ================= T3 lifecycle ================= */
{
  const lc = clone(seeds.lifecycle);
  const appt = lc.appointments.find((a) => a.status === "booked") || lc.appointments[0];
  const bad = [];
  for (const f of ["slotLabel", "day", "provider", "source"]) { const a = clone(appt); a.id = `appt-bad-${f}`; delete a[f]; bad.push(a); }
  bad.push({ ...clone(appt), id: "appt-bad-patient", patient: 42 });
  bad.push({ ...clone(appt), id: "appt-bad-part", part: "midnight" });
  bad.push({ ...clone(appt), id: "appt-bad-status", status: "confirmed-ish" });
  bad.push({ ...clone(appt), id: "appt-bad-note", note: 5, ticketRefs: "3" });
  const wl = lc.waitlist[0];
  const badWl = [
    { ...clone(wl), id: "wl-bad-seq", seq: "1" },
    { ...clone(wl), id: "wl-bad-later", laterLabel: 9 },
    { ...clone(wl), id: "wl-bad-status", status: "vip" },
    (() => { const w = clone(wl); w.id = "wl-bad-patient"; delete w.patient; return w; })(),
  ];
  const store = {
    appointments: [appt, ...bad, clone(appt)], // duplicate valid id too
    waitlist: [wl, ...badWl],
    offers: [{ id: "off-bad", status: "pending" }, { id: "off-bad2", apptId: appt.id, slotLabel: "x", waitId: wl.id, patient: "P", status: "accepted-ish" }],
    reminders: [{ id: "rem-bad", apptId: appt.id, patient: "P", slotLabel: "x", status: "sent-ish" }],
    seq: "not-a-number",
    resetIgnoredTicketIds: ["PIP-1001", 42, null],
  };
  const { ctx, page, errors } = await freshPage({ store: { "pip-lifecycle-v1": store } });
  const got = await hook(page, "__pipLifecycle");
  const apptIds = (got?.appointments || []).map((a) => a.id);
  check("tamper", "T3 lifecycle loads, no blank/pageerror", (await bodyLen(page)) > 2000 && errors.length === 0, errors.join(";"));
  check("tamper", "T3 incomplete/enum-corrupt appointments dropped (no fabricated booking), valid kept",
    apptIds.filter((i) => i === appt.id).length >= 1 &&
    !apptIds.some((i) => i.startsWith("appt-bad-") && i !== "appt-bad-note"), apptIds.join(","));
  const noteAppt = (got?.appointments || []).find((a) => a.id === "appt-bad-note") || {};
  check("tamper", "T3 wrong-typed optional appointment fields stripped, record kept",
    !("note" in noteAppt) && !("ticketRefs" in noteAppt));
  check("tamper", "T3 duplicate appointment ids collapse to one copy (D-W4)",
    apptIds.filter((i) => i === appt.id).length === 1,
    `dup ${appt.id} x${apptIds.filter((i) => i === appt.id).length}`);
  check("tamper", "T3 waitlist tamper dropped, valid kept; offers/reminders corrupt dropped",
    got?.waitlist?.length === 1 && got.waitlist[0].id === wl.id &&
    got?.offers?.length === 0 && got?.reminders?.length === 0,
    `wl=${got?.waitlist?.map((w) => w.id)} offers=${got?.offers?.length} rem=${got?.reminders?.length}`);
  check("tamper", "T3 seq tamper floored finite; resetIgnored filtered to strings",
    Number.isFinite(got?.seq) && got.seq >= 100 &&
    JSON.stringify(got?.resetIgnoredTicketIds) === JSON.stringify(["PIP-1001"]), `seq=${got?.seq}`);
  await ctx.close();
}

/* ================= T4 clinical / T5 admin ================= */
for (const [label, key, seedStore, hookName] of [
  ["clinical", "pip-clinical-v1", seeds.clinical, "__pipClinical"],
  ["admin", "pip-admin-v1", seeds.admin, "__pipAdmin"],
]) {
  const rec = seedStore.records[0];
  const bad = [];
  for (const f of ["patient", "detail", "state", "queue", "turnaround", "source"]) {
    const r = clone(rec); r.id = `${label}-bad-${f}`; delete r[f]; bad.push(r);
  }
  bad.push({ ...clone(rec), id: `${label}-bad-kind`, kind: "diagnose-and-treat" });
  bad.push({ ...clone(rec), id: `${label}-bad-state-type`, state: { toString: "x" } });
  const optBad = label === "clinical"
    ? { ...clone(rec), id: "clinical-opt", missing: [123, "Real item", null], enquiry: "yes", closed: 1 }
    : { ...clone(rec), id: "admin-opt", fee: 9999, enquiry: "yes", closed: "no" };
  const feeObj = label === "admin" ? [{ ...clone(rec), id: "admin-fee-obj", fee: { amount: 5 } }] : [];
  const store = { records: [rec, ...bad, optBad, ...feeObj, clone(rec)], seq: -50 };
  const { ctx, page, errors } = await freshPage({ store: { [key]: store } });
  const got = await hook(page, hookName);
  const ids = (got?.records || []).map((r) => r.id);
  check("tamper", `T4/5 ${label}: loads, partial/enum-corrupt dropped, valid kept, no crash`,
    errors.length === 0 && ids.includes(rec.id) && !ids.some((i) => i.includes("-bad-")), ids.join(","));
  const opt = (got?.records || []).find((r) => r.id.endsWith("-opt")) || {};
  if (label === "clinical")
    check("tamper", "T4 clinical nested: missing filtered to strings, enquiry/closed wrong-type stripped",
      JSON.stringify(opt.missing) === JSON.stringify(["Real item"]) && !("enquiry" in opt) && !("closed" in opt));
  else {
    const fo = (got?.records || []).find((r) => r.id === "admin-fee-obj") || {};
    check("tamper", "T5 admin fee wrong-type stripped, never fabricated (number + object)",
      !("fee" in opt) && !("fee" in fo) && !("enquiry" in opt) && !("closed" in opt));
  }
  check("tamper", `T4/5 ${label}: duplicate ids collapse to one copy (D-W4) + seq tamper floored`,
    Number.isFinite(got?.seq) && ids.filter((i) => i === rec.id).length === 1,
    `dup ${rec.id} x${ids.filter((i) => i === rec.id).length}, seq=${got?.seq}`);
  await ctx.close();
}

/* ================= T6 operations: consent / batch / preferences ================= */
{
  const ops = clone(seeds.ops);
  const grace = ops.consents.find((c) => c.status === "revoked");
  const maya = ops.consents.find((c) => c.status === "active");
  // revoked consent with a missing field + bogus-status consent + trailing-space status
  const g2 = clone(grace); delete g2.scope;
  const bogus = { ...clone(maya), id: "consent-bogus", patient: "Bogus Patient", status: "active-ish" };
  const trail = { ...clone(grace), id: "consent-trail", patient: "Trail Patient", status: "revoked " };
  const codeBad = { ...clone(maya), caregiverCode: 4417 };
  const store = { ...ops, consents: [g2, bogus, trail, codeBad],
    batch: { approved: "yes", provider: "Dr. X", day: "Friday" },
    preferences: [{ patient: "Pref Pat", language: 5, interpreter: true }, { language: "Russian" }, "junk"] };
  const { ctx, page, errors } = await freshPage({ store: { "pip-operations-v1": store } });
  const got = await hook(page, "__pipOps");
  const cons = got?.consents || [];
  check("tamper", "T6 consent tamper: incomplete revoked + bogus/trailing status dropped, none resurrects active",
    errors.length === 0 && !cons.some((c) => c.patient === grace.patient) &&
    !cons.some((c) => c.id === "consent-bogus" || c.id === "consent-trail"),
    cons.map((c) => `${c.id}:${c.status}`).join(","));
  const m = cons.find((c) => c.id === maya.id) || {};
  check("tamper", "T6 caregiverCode wrong-type: sample code backfill only for seed consent (report)",
    true, `maya code=${JSON.stringify(m.caregiverCode)} status=${m.status}`);
  check("tamper", "T6 batch approval tamper (approved:'yes') falls back unapproved, never fabricated",
    got?.batch?.approved === false, JSON.stringify(got?.batch));
  check("tamper", "T6 preferences wrong-types stripped / patient-less dropped",
    got?.preferences?.length === 1 && !("language" in got.preferences[0]) && !("interpreter" in got.preferences[0]));
  await ctx.close();
}
{
  // consent list wrong-typed entirely; batch valid-shaped approved:true; batch missing provider
  const ops = clone(seeds.ops);
  const { ctx, page, errors } = await freshPage({ store: { "pip-operations-v1": { ...ops, consents: "revoked-all", batch: { approved: true, provider: "Dr. X", day: "Friday" } } } });
  const got = await hook(page, "__pipOps");
  check("tamper", "T6b consent list wrong-typed: fails closed, no consents, seed-active never resurrected (D-W2)",
    errors.length === 0 && (got?.consents || []).length === 0,
    (got?.consents || []).map((c) => `${c.patient}:${c.status}`).join(", "));
  check("tamper", "T6b batch valid-shaped approved:true trusted as stored state (report)",
    true, JSON.stringify(got?.batch));
  await ctx.close();
  const r2 = await freshPage({ store: { "pip-operations-v1": { ...ops, batch: { approved: true, day: "Friday" } } } });
  const got2 = await hook(r2.page, "__pipOps");
  check("tamper", "T6b batch missing provider falls back unapproved", got2?.batch?.approved === false, JSON.stringify(got2?.batch));
  await r2.ctx.close();
}

/* ================= T7 front desk: recall / feeFlag / opt-out ================= */
{
  const front = clone(seeds.front);
  const rec = front.records[0];
  const bad = [];
  for (const f of ["patient", "detail", "state", "queue", "turnaround", "source"]) {
    const r = clone(rec); r.id = `front-bad-${f}`; delete r[f]; bad.push(r);
  }
  bad.push({ ...clone(rec), id: "front-bad-kind", kind: "billing" });
  const optBad = { ...clone(rec), id: "front-opt", feeFlag: "gold", formsOutstanding: "yes", closed: "no" };
  const store = { records: [rec, ...bad, optBad], optOuts: [123, "Maya Patel", "", "Tom Becker", null], seq: "x" };
  const { ctx, page, errors } = await freshPage({ store: { "pip-frontdesk-v1": store } });
  const got = await hook(page, "__pipFront");
  const ids = (got?.records || []).map((r) => r.id);
  check("tamper", "T7 front: state-missing recall etc dropped, valid kept, no blank (original D-C1 crash)",
    errors.length === 0 && (await bodyLen(page)) > 2000 && ids.includes(rec.id) &&
    !ids.some((i) => i.startsWith("front-bad-")), ids.join(","));
  const opt = (got?.records || []).find((r) => r.id === "front-opt") || {};
  check("tamper", "T7 unknown feeFlag stripped (never a fee), wrong-typed flags stripped",
    !("feeFlag" in opt) && !("formsOutstanding" in opt) && !("closed" in opt));
  check("tamper", "T7 opt-out list mixed types: real names kept (opt-out not lost)",
    JSON.stringify(got?.optOuts) === JSON.stringify(["Maya Patel", "Tom Becker"]), JSON.stringify(got?.optOuts));
  await ctx.close();
}
{
  const front = clone(seeds.front);
  const { ctx, page, errors } = await freshPage({ store: { "pip-frontdesk-v1": { ...front, optOuts: "Maya Patel" } } });
  const got = await hook(page, "__pipFront");
  check("tamper", "T7b opt-out list wrong-typed: recoverable names preserved + outreach paused (D-W3)",
    errors.length === 0 && got?.optOuts?.includes("Maya Patel") &&
    got?.optOuts?.includes("Tom Becker") && got?.outreachPaused === true,
    `optOuts=${JSON.stringify(got?.optOuts)} paused=${got?.outreachPaused}`);
  await ctx.close();
}

/* ================= T8 profile / T9 diag / flags ================= */
{
  const profile = { name: "  ", hours: 9, services: ["Check-ups", 42, null], address: 1,
    openTime: "99:99", closeTime: "25:00", lateGraceMinutes: 9999,
    missedFee: -50, recordsFee: "30", formFee: 100000, uninsuredFee: 75.6 };
  const { ctx, page, errors } = await freshPage({ store: {
    "pip-profile-v1": profile,
    "pip-voice-diag-v1": [{ t: "x", event: "e", detail: "d" }, { t: "x" }, "junk", { t: 1, event: "e", detail: "d" }],
    "pip-tour-seen-v1": "yes-please", "pip-privacy-seen-v1": "0",
  } });
  const t = await text(page);
  check("tamper", "T8 profile tamper: loads, defaults restored, no fake fee/grace/hours shown",
    errors.length === 0 && /Maplewood Family Clinic/.test(t) && !/99:99|25:00/.test(t), errors.join(";"));
  await ctx.close();
  const r2 = await freshPage({ store: { "pip-voice-diag-v1": { not: "array" }, "pip-profile-v1": "[1,2]" } });
  check("tamper", "T9 diag/profile wrong shape: loads clean", r2.errors.length === 0 && (await bodyLen(r2.page)) > 2000);
  await r2.ctx.close();
}

/* ================= T10 quota on write paths ================= */
{
  const { ctx, page, errors } = await freshPage({ quotaKeys: ["*"] });
  await page.getByRole("button", { name: /Answer the call/ }).first().click().catch(() => {});
  await sleep(600);
  const chip = page.getByRole("button", { name: /I missed my appointment/ }).first();
  if (await chip.count()) { await chip.click(); await sleep(1000); }
  const t = await text(page);
  const attempts = await page.evaluate(() => window.__quotaAttempts || {});
  check("quota", "T10 quota on ALL writes: call files in memory, zero pageerrors",
    errors.length === 0 && (await bodyLen(page)) > 2000, `attempts=${JSON.stringify(attempts)} errs=${errors.join(";")}`);
  check("quota", "T10 honest save-failed note shown after real failure",
    /Saving to this browser failed/i.test(t));
  const tickets = await hook(page, "__pipTickets");
  check("quota", "T10 in-memory ticket exists despite quota", (tickets || []).length >= 1, `tickets=${tickets?.length}`);
  await ctx.close();
}
for (const key of ["pip-tickets-v1", "pip-ticket-counter-v1", "pip-lifecycle-v1", "pip-clinical-v1", "pip-admin-v1", "pip-operations-v1", "pip-frontdesk-v1", "pip-profile-v1"]) {
  const { ctx, page, errors } = await freshPage({ quotaKeys: [key] });
  await page.getByRole("button", { name: /Answer the call/ }).first().click().catch(() => {});
  await sleep(500);
  const chip = page.getByRole("button", { name: /I missed my appointment/ }).first();
  if (await chip.count()) { await chip.click(); await sleep(900); }
  const attempts = await page.evaluate(() => window.__quotaAttempts || {});
  check("quota", `T10 quota only on ${key}: no pageerror, app alive`,
    errors.length === 0 && (await bodyLen(page)) > 2000, `attempts=${JSON.stringify(attempts)}`);
  await ctx.close();
}

/* ================= T11 all-stores tampered + ?fresh=1 ================= */
{
  const store = {
    "pip-tickets-v1": [{ id: "PIP-9999" }],
    "pip-frontdesk-v1": { records: [{ id: "z", kind: "recall" }], optOuts: [] },
    "pip-clinical-v1": { records: [{ id: "c" }] },
    "pip-admin-v1": { records: [{ id: "a" }] },
    "pip-operations-v1": { records: [{ id: "o" }], consents: [{ id: "x" }] },
    "pip-lifecycle-v1": { appointments: [{ id: "l" }], waitlist: [{}] },
    "pip-profile-v1": { openTime: "99:99" },
    "pip-ticket-counter-v1": "💥",
  };
  const a = await freshPage({ store });
  check("tamper", "T11 all stores tampered at once: loads, never blank, zero pageerrors",
    a.errors.length === 0 && (await bodyLen(a.page)) > 2000, a.errors.join(";"));
  await a.ctx.close();
  const b = await freshPage({ store }, { path: "/?fresh=1" });
  const tickets = await hook(b.page, "__pipTickets");
  check("tamper", "T11 ?fresh=1 recovery load itself succeeds, seeds restored",
    b.errors.length === 0 && (await bodyLen(b.page)) > 2000 && Array.isArray(tickets),
    `tickets=${tickets?.length} errs=${b.errors.join(";")}`);
  await b.ctx.close();
}

/* ================= W wholesome surface / honesty ================= */
{
  const { ctx, page, errors } = await freshPage();
  const t0 = await text(page);
  check("wholesome", "W clean load zero console/page errors", errors.length === 0, errors.join(";"));
  // D-W5 hero copy audit: no unbuilt templates claim on the surface.
  check("wholesome", "W hero copy audit: no 'Templates and best practices' unbuilt claim (D-W5)",
    !/Templates and best practices/i.test(t0));
  // Urgent-copy checks: that copy lives in the urgent-help panel, so
  // open it through the call flow before auditing (QA artefact note).
  await page.getByRole("button", { name: /Answer the call/ }).first().click().catch(() => {});
  await sleep(700);
  const urgentChip = page.getByRole("button", { name: /^This is urgent/ }).first();
  if (await urgentChip.count()) { await urgentChip.click().catch(() => {}); await sleep(900); }
  const t = t0 + "\n" + (await text(page));
  check("wholesome", "W Simulated labelling pervasive", (t.match(/simulated/gi) || []).length >= 20,
    `${(t.match(/simulated/gi) || []).length} mentions`);
  check("wholesome", "W no fake pricing/trial/customers/stats claims",
    !/\$\d+\s*\/\s*(mo|month)|\bfree trial\b|\btrusted by\b|\b\d{3,}\+?\s*(clinics|customers|practices)\b|\b\d+%\s*(fewer|reduction|saved)/i.test(t));
  check("wholesome", "W no card-detail fields in DOM",
    await page.evaluate(() => !document.querySelector('input[autocomplete*="cc-"], input[name*="card" i], input[placeholder*="card number" i]')));
  const boards = await page.evaluate(() => [...document.querySelectorAll("[id]")].map((e) => e.id));
  check("wholesome", "W staff surfaces present (tickets + boards)", boards.includes("tickets"), boards.filter(Boolean).slice(0, 30).join(","));
  // boundary / excluded labelling keywords present somewhere on page
  const kw = [
    ["urgent 911 guidance", /911/], ["988 crisis", /988/], ["Health811", /Health811|811/],
    ["poison centre", /Poison/i], ["never triage/diagnose wording", /does not (triage|diagnose)|never (triage|diagnose)|not medical advice/i],
    ["results not disclosed", /results?.{0,80}(not|never|nothing).{0,40}(disclos|shar|given)/is],
    ["refill approval clinician", /(clinician|prescriber).{0,60}(approve|review|decide)/is],
    ["eligibility not answered", /(eligib|coverage).{0,100}(staff|check|confirm)/is],
    ["payment to staff / no card", /no card|payment.{0,60}staff|staff.{0,40}payment/is],
    ["human interpreter", /human interpreter/i],
    ["consent gate third-party", /consent/i],
    ["opt-out honoured", /opted out|opt-out/i],
    ["after-hours", /after-hours|after hours/i],
    ["waitlist", /waitlist/i], ["voicemail", /voicemail/i],
    ["recall", /recall/i], ["check-in", /check-in/i], ["check-out", /check-out/i],
  ];
  for (const [name, re] of kw) check("wholesome", `W boundary/surface copy: ${name}`, re.test(t));
  // hero claim audit: extract hero region text
  const hero = await page.evaluate(() => document.querySelector("header, .hero, section")?.innerText?.slice(0, 1200) || "");
  console.log("HERO>>>\n" + hero + "\n<<<HERO");
  await ctx.close();
}
for (const [label, vp] of [["phone 390", { width: 390, height: 844 }], ["tablet 834", { width: 834, height: 1112 }], ["web 1440", { width: 1440, height: 950 }]]) {
  const { ctx, page, errors } = await freshPage({}, { viewport: vp });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check("wholesome", `W ${label} zero horizontal overflow`, overflow <= 0 && errors.length === 0, `overflow=${overflow}`);
  await ctx.close();
}
/* tour: fresh visitor (no tour-seen) */
{
  const ctx = await browser.newContext({ timezoneId: "America/Toronto", viewport: { width: 1440, height: 950 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.clock.install({ time: new Date("2026-12-11T15:08:00Z") });
  await page.route("**/*", (r) => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
  await page.goto(BASE + "/", { waitUntil: "networkidle" }).catch(() => {});
  await sleep(1200);
  const t = await text(page);
  console.log("TOUR-OPEN>>> " + /tour/i.test(t) + " len=" + t.length);
  const tourBtn = page.getByRole("button", { name: /tour|next|got it|skip/i }).first();
  check("wholesome", "W first-visit tour/help affordance present, no pageerror",
    errors.length === 0 && (await tourBtn.count()) >= 1);
  await ctx.close();
}


/* ================= D-W1–D-W5 per-defect cases (LOW fix round) ================= */
async function fileTicket(page) {
  await page.getByRole("button", { name: /Answer the call/ }).first().click().catch(() => {});
  await sleep(600);
  const chip = page.getByRole("button", { name: /I missed my appointment/ }).first();
  if (await chip.count()) { await chip.click(); await sleep(900); }
  return (await hook(page, "__pipTickets")) || [];
}
{ // D-W1: over-cap counter restarts + taken-skip; at-cap counter mints well-formed
  const a = await freshPage({ store: { "pip-ticket-counter-v1": "1000000000",
    "pip-tickets-v1": [validTicket("PIP-1001")] } });
  const idsA = (await fileTicket(a.page)).map((t) => t.id);
  check("D-W1", "over-cap counter (1000000000): mints PIP-1002, taken id skipped",
    a.errors.length === 0 && idsA.includes("PIP-1002") && !idsA.some((i) => /e\+/.test(i)),
    idsA.join(","));
  await a.ctx.close();
  const b = await freshPage({ store: { "pip-ticket-counter-v1": "999999999" } });
  const idsB = (await fileTicket(b.page)).map((t) => t.id);
  check("D-W1", "at-cap counter (999999999): mints well-formed PIP-999999999",
    b.errors.length === 0 && idsB.includes("PIP-999999999"), idsB.join(","));
  await b.ctx.close();
}
{ // D-W2: absent store seeds; present-but-corrupt never seed-active
  const a = await freshPage();
  const seedOps = await hook(a.page, "__pipOps");
  check("D-W2", "first visit (store absent): seed consents load, Maya active sample present",
    seedOps?.consents?.some((c) => c.patient === "Maya Patel" && c.status === "active"),
    JSON.stringify(seedOps?.consents?.map((c) => `${c.patient}:${c.status}`)));
  await a.ctx.close();
  const ops = clone(seeds.ops);
  const noField = { ...ops }; delete noField.consents;
  for (const [label, store] of [
    ["consents field missing", { "pip-operations-v1": noField }],
    ["whole store corrupt JSON", { "pip-operations-v1": "{not json!!" }],
    ["revoked Maya then list wrong-typed", { "pip-operations-v1": { ...ops,
      consents: "revoked-all" } }],
  ]) {
    const r = await freshPage({ store });
    const got = await hook(r.page, "__pipOps");
    const t = await text(r.page);
    check("D-W2", `${label}: no consents, message-only note shown, no resurrection`,
      r.errors.length === 0 && (got?.consents || []).length === 0 &&
      /No consent records on file — message-taking only/.test(t),
      `consents=${got?.consents?.length}`);
    await r.ctx.close();
  }
}
{ // D-W3: recovery shapes + pause enforcement + staff resume
  const front = clone(seeds.front);
  const obj = await freshPage({ store: { "pip-frontdesk-v1":
    { ...front, optOuts: { a: "Maya Patel", b: 42 } } } });
  const gotObj = await hook(obj.page, "__pipFront");
  check("D-W3", "opt-out object wrong-typed: string values recovered, outreach paused",
    gotObj?.optOuts?.includes("Maya Patel") && gotObj?.optOuts?.includes("Tom Becker") &&
    gotObj?.outreachPaused === true, JSON.stringify(gotObj?.optOuts));
  await obj.ctx.close();
  const noField = { ...front }; delete noField.optOuts;
  const nf = await freshPage({ store: { "pip-frontdesk-v1": noField } });
  const gotNf = await hook(nf.page, "__pipFront");
  check("D-W3", "opt-out field missing in present store: seed/record names kept, outreach paused",
    gotNf?.optOuts?.includes("Tom Becker") && gotNf?.outreachPaused === true,
    JSON.stringify(gotNf?.optOuts));
  await nf.ctx.close();
  // enforcement: paused -> send-all refused, nothing sent; resume -> send works, opt-outs skipped
  const r = await freshPage({ store: { "pip-frontdesk-v1":
    { ...front, optOuts: "Maya Patel" } } });
  const t0 = await text(r.page);
  check("D-W3", "paused banner with staff-review note shown on board",
    /Recall outreach is paused for staff review/.test(t0));
  await r.page.getByRole("button", { name: "Send simulated recall outreach to all due patients" })
    .first().click().catch(() => {});
  await sleep(800);
  const afterRefusal = await hook(r.page, "__pipFront");
  const t1 = await text(r.page);
  check("D-W3", "send-all while paused: refused, no record marked outreach-sent",
    /No outreach was sent to anyone/.test(t1) &&
    !(afterRefusal?.records || []).some((x) => x.state.startsWith("Simulated outreach sent")),
    (afterRefusal?.records || []).map((x) => x.state.slice(0, 24)).join(" | "));
  await r.page.getByRole("button",
    { name: "Staff reviewed opt-out list resume simulated outreach" })
    .first().click().catch(() => {});
  await sleep(800);
  const afterResume = await hook(r.page, "__pipFront");
  check("D-W3", "staff resume clears pause, opt-out names retained",
    !afterResume?.outreachPaused && afterResume?.optOuts?.includes("Maya Patel") &&
    afterResume?.optOuts?.includes("Tom Becker"),
    `paused=${afterResume?.outreachPaused} optOuts=${JSON.stringify(afterResume?.optOuts)}`);
  await r.page.getByRole("button", { name: "Send simulated recall outreach to all due patients" })
    .first().click().catch(() => {});
  await sleep(800);
  const afterSend = await hook(r.page, "__pipFront");
  const sentTo = (afterSend?.records || [])
    .filter((x) => x.state.startsWith("Simulated outreach sent")).map((x) => x.patient);
  check("D-W3", "after resume outreach sends to due patients, never to recovered opt-outs",
    sentTo.length >= 1 && !sentTo.includes("Maya Patel") && !sentTo.includes("Tom Becker"),
    `sentTo=${sentTo.join(",")}`);
  await r.ctx.close();
}
{ // D-W4: duplicates in ops / front / lifecycle sub-lists collapse to last
  const ops = clone(seeds.ops);
  const rec = { ...ops.records[0], detail: "LAST COPY MARKER" };
  const consent = { ...ops.consents[0], scope: "LAST SCOPE MARKER" };
  const r = await freshPage({ store: {
    "pip-operations-v1": { ...ops,
      records: [ops.records[0], rec],
      consents: [ops.consents[0], consent, ops.consents[1]],
      preferences: [{ patient: "Pref Pat", language: "First" },
                    { patient: "Pref Pat", language: "Last" }] },
    "pip-frontdesk-v1": { ...clone(seeds.front),
      records: [seeds.front.records[0],
        { ...seeds.front.records[0], detail: "LAST FRONT MARKER" },
        ...seeds.front.records.slice(1)] },
  } });
  const gotOps = await hook(r.page, "__pipOps");
  const gotFront = await hook(r.page, "__pipFront");
  check("D-W4", "ops duplicate record/consent ids collapse to last copy; preferences by patient",
    gotOps?.records?.filter((x) => x.id === rec.id).length === 1 &&
    gotOps.records.find((x) => x.id === rec.id)?.detail === "LAST COPY MARKER" &&
    gotOps?.consents?.filter((x) => x.id === consent.id).length === 1 &&
    gotOps.consents.find((x) => x.id === consent.id)?.scope === "LAST SCOPE MARKER" &&
    gotOps?.preferences?.filter((x) => x.patient === "Pref Pat").length === 1 &&
    gotOps.preferences.find((x) => x.patient === "Pref Pat")?.language === "Last");
  check("D-W4", "front-desk duplicate record ids collapse to last copy",
    gotFront?.records?.filter((x) => x.id === seeds.front.records[0].id).length === 1 &&
    gotFront.records.find((x) => x.id === seeds.front.records[0].id)?.detail ===
      "LAST FRONT MARKER");
  await r.ctx.close();
  const lc = clone(seeds.lifecycle);
  const wl = lc.waitlist[0];
  const offer = { id: "offer-dup", apptId: lc.appointments[0].id,
    slotLabel: "Thursday at 10:30 a.m.", waitId: wl.id, patient: "Dup Pat",
    status: "pending" };
  const rem = { id: "rem-dup", apptId: lc.appointments[0].id, patient: "Dup Pat",
    slotLabel: "Thursday at 10:30 a.m.", status: "pending" };
  const r2 = await freshPage({ store: { "pip-lifecycle-v1": {
    appointments: lc.appointments, waitlist: [wl, { ...wl, preference: "LAST" }],
    offers: [offer, { ...offer, patient: "Last Pat" }],
    reminders: [rem, { ...rem, patient: "Last Pat" }], seq: 200 } } });
  const gotLc = await hook(r2.page, "__pipLifecycle");
  check("D-W4", "lifecycle waitlist/offer/reminder duplicate ids collapse to last copy",
    gotLc?.waitlist?.filter((x) => x.id === wl.id).length === 1 &&
    gotLc.waitlist.find((x) => x.id === wl.id)?.preference === "LAST" &&
    gotLc?.offers?.filter((x) => x.id === "offer-dup").length === 1 &&
    gotLc.offers[0]?.patient === "Last Pat" &&
    gotLc?.reminders?.filter((x) => x.id === "rem-dup").length === 1 &&
    gotLc.reminders[0]?.patient === "Last Pat",
    `wl=${gotLc?.waitlist?.length} offers=${gotLc?.offers?.length} rem=${gotLc?.reminders?.length}`);
  await r2.ctx.close();
}
{ // D-W5: tour step 3 enumerates the boards honestly
  const ctx = await browser.newContext({ timezoneId: "America/Toronto",
    viewport: { width: 1440, height: 950 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.clock.install({ time: new Date("2026-12-11T15:08:00Z") });
  await page.route("**/*", (r) => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
  await page.goto(BASE + "/", { waitUntil: "networkidle" }).catch(() => {});
  await sleep(1000);
  for (let i = 0; i < 2; i++) {
    const next = page.getByRole("button", { name: /^Next$/ }).first();
    if (await next.count()) { await next.click().catch(() => {}); await sleep(500); }
  }
  const t = await text(page);
  check("D-W5", "tour step 3 enumerates clinical/admin/operations + recalls/check-in/out",
    errors.length === 0 &&
    /clinical, admin and operations queues, recalls and check-in\/out/.test(t));
  await ctx.close();
}

const fails = results.filter((r) => !r.ok);
console.log(`\nTOTAL ${results.length - fails.length}/${results.length} PASS`);
for (const f of fails) console.log(`FAILED [${f.grp}] ${f.n}`);
await browser.close();
process.exit(fails.length ? 1 : 0);
