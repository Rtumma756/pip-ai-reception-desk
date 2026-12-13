// PIP wholesome-verification independent QA probe (fresh tamper battery +
// wholesome surface/honesty checks). Headless Chromium, stubbed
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
    new Set(ids).size === ids.length, `ids=${ids.join(",")} errs=${errors.join(";")}`);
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
  check("tamper", "T3 duplicate appointment ids: counted honestly (report dup count)",
    true, `dup ${appt.id} x${apptIds.filter((i) => i === appt.id).length}`);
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
  check("tamper", `T4/5 ${label}: duplicate ids + seq tamper (report)`, Number.isFinite(got?.seq),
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
  check("tamper", "T6b consent list wrong-typed: seed fallback (report who is active — resurrection check)",
    errors.length === 0, (got?.consents || []).map((c) => `${c.patient}:${c.status}`).join(", "));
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
  check("tamper", "T7b opt-out list wrong-typed: seed fallback (report — non-seed opt-out survival)",
    errors.length === 0, `optOuts=${JSON.stringify(got?.optOuts)}`);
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
  const t = await text(page);
  check("wholesome", "W clean load zero console/page errors", errors.length === 0, errors.join(";"));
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

const fails = results.filter((r) => !r.ok);
console.log(`\nTOTAL ${results.length - fails.length}/${results.length} PASS`);
for (const f of fails) console.log(`FAILED [${f.grp}] ${f.n}`);
await browser.close();
process.exit(fails.length ? 1 : 0);
