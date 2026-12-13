// PIP wholesome LOW fix-round INDEPENDENT re-QA probe (D-W1–D-W5 fresh
// attacks; own cases, not the builder's). Headless Chromium, stubbed
// SpeechRecognition plainly (real voice/mic/iOS Safari = user's batched
// phone test), external routes aborted, clock fixed 2026-12-11T15:08Z.
// Run: node scripts/verify-wholesome-fixround-independent.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = (process.argv[2] || "http://localhost:3241").replace(/\/$/, "");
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
      // once: inject only on first load so reload-persistence is genuine
      if (!inj.once || !sessionStorage.getItem("__qa_injected")) {
        for (const [k, v] of Object.entries(inj.store || {}))
          localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
        sessionStorage.setItem("__qa_injected", "1");
      }
      localStorage.setItem("pip-tour-seen-v1", "1");
      localStorage.setItem("pip-privacy-seen-v1", "1");
    } catch { /* ignore */ }
  }, { ...inject, once: !!opts.once });
  await page.route("**/*", (r) => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
  await page.goto(BASE + "/", { waitUntil: "networkidle" }).catch(() => {});
  await sleep(800);
  return { ctx, page, errors };
}
const hook = (page, h) => page.evaluate((x) => window[x]?.() ?? null, h);
const text = (page) => page.evaluate(() => document.body.innerText);
const clone = (o) => JSON.parse(JSON.stringify(o));
const uniq = (a) => new Set(a).size === a.length;

const seedCtx = await freshPage();
const seeds = {
  clinical: await hook(seedCtx.page, "__pipClinical"),
  admin: await hook(seedCtx.page, "__pipAdmin"),
  ops: await hook(seedCtx.page, "__pipOps"),
  front: await hook(seedCtx.page, "__pipFront"),
  lifecycle: await hook(seedCtx.page, "__pipLifecycle"),
};
check("setup", "seed stores captured", Object.values(seeds).every(Boolean));
await seedCtx.ctx.close();

const validTicket = (id) => ({
  id, scenario: "Missed appointment", status: "Open", caller: "Valid Vera (sample)",
  need: "Rebook", preferred: "Thu morning", slot: "Thu 10:30", callback: "Callback Thu",
  outcome: "Rebooked (simulated)", needsHuman: true,
  transcript: [{ who: "caller", text: "I missed my appointment" }],
  notes: [], timeline: [{ type: "filed", label: "Ticket filed" }],
});
async function fileTicket(page) {
  await page.getByRole("button", { name: /Answer the call/ }).first().click().catch(() => {});
  await sleep(550);
  const chip = page.getByRole("button", { name: /I missed my appointment/ }).first();
  if (await chip.count()) { await chip.click(); await sleep(850); }
  return (await hook(page, "__pipTickets")) || [];
}

/* ============ D-W1 counter variants ============ */
for (const [label, counter, taken, expect] of [
  ["float 1002.9", "1002.9", ["PIP-1001"], "PIP-1002"],
  ["negative -5000", "-5000", ["PIP-1001", "PIP-1002", "PIP-1003"], "PIP-1004"],
  ["string junk 1005abc", "1005abc", [], "PIP-1001"],
  ["hex 0x3E9", "0x3E9", [], "PIP-1001"],
  ["exponent 1e3", "1e3", [], "PIP-1001"],
  ["leading zeros 0001005", "0001005", ["PIP-1005"], "PIP-1006"],
  ["valid 1005 taken-chain", "1005", ["PIP-1005", "PIP-1006"], "PIP-1007"],
  ["at-cap taken", "999999999", ["PIP-999999999"], "PIP-1000000000"],
]) {
  const r = await freshPage({ store: {
    "pip-ticket-counter-v1": counter,
    "pip-tickets-v1": taken.map(validTicket),
  } });
  const ids = (await fileTicket(r.page)).map((t) => t.id);
  check("D-W1", `counter ${label}: mints ${expect}, unique, well-formed, no crash`,
    r.errors.length === 0 && ids.includes(expect) && uniq(ids) &&
    ids.every((i) => /^PIP-\d+$/.test(i)), ids.join(","));
  await r.ctx.close();
}
{ // huge seq in every store caps, never exponential
  const store = {
    "pip-clinical-v1": { ...clone(seeds.clinical), seq: 999999999999999999999 },
    "pip-admin-v1": { ...clone(seeds.admin), seq: 1e21 },
    "pip-operations-v1": { ...clone(seeds.ops), seq: -5 },
    "pip-frontdesk-v1": { ...clone(seeds.front), seq: "999999999999" },
  };
  const r = await freshPage({ store });
  const seqs = [await hook(r.page, "__pipClinical"), await hook(r.page, "__pipAdmin"),
    await hook(r.page, "__pipOps"), await hook(r.page, "__pipFront")].map((s) => s?.seq);
  check("D-W1", "huge/negative/string store seqs capped sane (<=999999999, finite)",
    r.errors.length === 0 && seqs.every((s) => Number.isFinite(s) && s <= 999999999 && s >= 100),
    seqs.join(","));
  await r.ctx.close();
}

/* ============ D-W2 consent corrupt variants ============ */
for (const [label, value] of [
  ["consents null", { ...clone(seeds.ops), consents: null }],
  ["consents number", { ...clone(seeds.ops), consents: 42 }],
  ["consents object", { ...clone(seeds.ops), consents: { maya: "active" } }],
  ["whole store JSON null", "null"],
  ["whole store JSON array", "[]"],
  ["whole store empty string", ""],
  ["whole store whitespace", "   "],
]) {
  const r = await freshPage({ store: { "pip-operations-v1": value } });
  const got = await hook(r.page, "__pipOps");
  check("D-W2", `${label}: fail-closed, zero consents, no seed-active resurrection`,
    r.errors.length === 0 && (got?.consents || []).length === 0,
    JSON.stringify((got?.consents || []).map((c) => `${c.patient}:${c.status}`)));
  await r.ctx.close();
}
{ // genuine revoked record survives; bogus-status active dropped
  const ops = clone(seeds.ops);
  const maya = { ...ops.consents[0], status: "revoked" };
  const bogus = { ...ops.consents[0], id: "consent-bogus", patient: "Bogus Pat", status: "Active" };
  const r = await freshPage({ store: { "pip-operations-v1": { ...ops, consents: [maya, bogus] } } });
  const got = await hook(r.page, "__pipOps");
  check("D-W2", "valid revoked Maya stays revoked; capitalised 'Active' consent dropped",
    got?.consents?.length === 1 && got.consents[0].status === "revoked",
    JSON.stringify(got?.consents?.map((c) => `${c.patient}:${c.status}`)));
  await r.ctx.close();
}
{ // revoke-then-corrupt sequence in one profile: corrupt after load, reload
  const ops = clone(seeds.ops);
  ops.consents = ops.consents.map((c) => c.patient === "Maya Patel" ? { ...c, status: "revoked" } : c);
  const r = await freshPage({ store: { "pip-operations-v1": ops } }, { once: true });
  const before = await hook(r.page, "__pipOps");
  await r.page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem("pip-operations-v1"));
    raw.consents = "corrupted-after-revoke";
    localStorage.setItem("pip-operations-v1", JSON.stringify(raw));
  });
  await r.page.reload({ waitUntil: "networkidle" }).catch(() => {});
  await sleep(800);
  const after = await hook(r.page, "__pipOps");
  check("D-W2", "revoke-then-corrupt-then-reload: revocation never resurrects active (absent/fail-closed)",
    before?.consents?.find((c) => c.patient === "Maya Patel")?.status === "revoked" &&
    !(after?.consents || []).some((c) => c.status === "active"),
    JSON.stringify((after?.consents || []).map((c) => `${c.patient}:${c.status}`)));
  await r.ctx.close();
}
{ // records corrupt but consents valid revoked: consent kept, batch not fabricated
  const ops = clone(seeds.ops);
  const r = await freshPage({ store: { "pip-operations-v1":
    { records: "junk", consents: [{ ...ops.consents[0], status: "revoked" }],
      preferences: "junk", batch: { approved: "yes" }, seq: 100 } } });
  const got = await hook(r.page, "__pipOps");
  check("D-W2", "records/batch corrupt + valid revoked consent: revoked kept, approval never fabricated",
    got?.consents?.length === 1 && got.consents[0].status === "revoked" &&
    got?.batch?.approved === false, JSON.stringify(got?.batch));
  await r.ctx.close();
}

/* ============ D-W3 opt-out corrupt variants ============ */
for (const [label, optOuts, mustInclude] of [
  ["optOuts number 42", 42, ["Tom Becker"]],
  ["optOuts null", null, ["Tom Becker"]],
  ["optOuts array with lost numeric entry", ["Maya Patel", 42], ["Maya Patel"]],
  ["optOuts array with null entry (lost name?)", ["Maya Patel", null], ["Maya Patel"]],
  ["optOuts array with blank entry (lost name?)", ["Maya Patel", "   "], ["Maya Patel"]],
]) {
  const r = await freshPage({ store: { "pip-frontdesk-v1": { ...clone(seeds.front), optOuts } } });
  const got = await hook(r.page, "__pipFront");
  check("D-W3", `${label}: names preserved + outreach paused`,
    r.errors.length === 0 && got?.outreachPaused === true &&
    mustInclude.every((n) => got?.optOuts?.includes(n)),
    `optOuts=${JSON.stringify(got?.optOuts)} paused=${got?.outreachPaused}`);
  await r.ctx.close();
}
{ // whole front store empty string
  const r = await freshPage({ store: { "pip-frontdesk-v1": "" } });
  const got = await hook(r.page, "__pipFront");
  check("D-W3", "whole front store empty string: outreach paused (completeness unprovable)",
    got?.outreachPaused === true, `optOuts=${JSON.stringify(got?.optOuts)} paused=${got?.outreachPaused}`);
  await r.ctx.close();
}
{ // healthy store: no pause (no false positive), duplicate opt-out names deduped
  const r = await freshPage({ store: { "pip-frontdesk-v1":
    { ...clone(seeds.front), optOuts: ["Tom Becker", "Tom Becker", "Maya Patel"] } } });
  const got = await hook(r.page, "__pipFront");
  check("D-W3", "healthy opt-out list: no pause, duplicate names deduped",
    !got?.outreachPaused && got?.optOuts?.length === 2, JSON.stringify(got?.optOuts));
  await r.ctx.close();
}
{ // pause: single send refused; patient-initiated book + opt-out still work;
  // pause survives reload; resume survives reload; opt-out excluded after resume
  const r = await freshPage({ store: { "pip-frontdesk-v1":
    { ...clone(seeds.front), optOuts: "Maya Patel" } } }, { once: true });
  await r.page.getByRole("button", { name: "Send simulated recall outreach to Sam Rivera" })
    .first().click().catch(() => {});
  await sleep(700);
  let got = await hook(r.page, "__pipFront");
  let t = await text(r.page);
  check("D-W3", "single send while paused refused, Sam not marked sent",
    /paused/i.test(t) && !got.records.find((x) => x.patient === "Sam Rivera" && x.kind === "recall")
      ?.state.startsWith("Simulated outreach sent"));
  await r.page.getByRole("button", { name: "Recall patient response book recall visit Sam Rivera" })
    .first().click().catch(() => {});
  await sleep(700);
  got = await hook(r.page, "__pipFront");
  check("D-W3", "patient-initiated book response works during pause",
    /booked/i.test(got.records.find((x) => x.patient === "Sam Rivera" && x.kind === "recall")?.state || ""),
    got.records.find((x) => x.patient === "Sam Rivera" && x.kind === "recall")?.state);
  await r.page.getByRole("button", { name: "Recall patient response opt out of recall contact Grace Liu" })
    .first().click().catch(() => {});
  await sleep(700);
  got = await hook(r.page, "__pipFront");
  check("D-W3", "patient-initiated opt-out during pause recorded + pause retained",
    got?.optOuts?.includes("Grace Liu") && got?.outreachPaused === true,
    JSON.stringify(got?.optOuts));
  await r.page.reload({ waitUntil: "networkidle" }).catch(() => {});
  await sleep(800);
  got = await hook(r.page, "__pipFront");
  check("D-W3", "pause + recovered/new opt-outs survive reload",
    got?.outreachPaused === true && got?.optOuts?.includes("Maya Patel") &&
    got?.optOuts?.includes("Grace Liu"), JSON.stringify(got?.optOuts));
  await r.page.getByRole("button", { name: "Staff reviewed opt-out list resume simulated outreach" })
    .first().click().catch(() => {});
  await sleep(700);
  await r.page.reload({ waitUntil: "networkidle" }).catch(() => {});
  await sleep(800);
  got = await hook(r.page, "__pipFront");
  check("D-W3", "staff resume survives reload, opt-outs retained",
    !got?.outreachPaused && got?.optOuts?.includes("Maya Patel") &&
    got?.optOuts?.includes("Grace Liu") && got?.optOuts?.includes("Tom Becker"));
  await r.page.getByRole("button", { name: "Send simulated recall outreach to all due patients" })
    .first().click().catch(() => {});
  await sleep(700);
  got = await hook(r.page, "__pipFront");
  const sentTo = got.records.filter((x) => x.state.startsWith("Simulated outreach sent")).map((x) => x.patient);
  check("D-W3", "after resume+reload send-all excludes every opt-out (Maya/Grace/Tom)",
    sentTo.length >= 1 && !sentTo.includes("Maya Patel") && !sentTo.includes("Grace Liu") &&
    !sentTo.includes("Tom Becker"), `sentTo=${sentTo.join(",")}`);
  await r.ctx.close();
}

/* ============ D-W4 duplicate ids in each store, counts correct ============ */
{
  const dup = (arr) => arr.flatMap((x) => [x, clone(x)]);
  const lc = clone(seeds.lifecycle);
  const r = await freshPage({ store: {
    "pip-clinical-v1": { ...clone(seeds.clinical), records: dup(seeds.clinical.records) },
    "pip-admin-v1": { ...clone(seeds.admin), records: dup(seeds.admin.records) },
    "pip-operations-v1": { ...clone(seeds.ops), records: dup(seeds.ops.records),
      consents: dup(seeds.ops.consents), preferences: dup(seeds.ops.preferences) },
    "pip-frontdesk-v1": { ...clone(seeds.front), records: dup(seeds.front.records) },
    "pip-lifecycle-v1": { appointments: dup(lc.appointments), waitlist: dup(lc.waitlist),
      offers: dup(lc.offers), reminders: dup(lc.reminders), seq: lc.seq },
    "pip-tickets-v1": [validTicket("PIP-9001"), validTicket("PIP-9001")],
  } });
  const [cl, ad, ops, fr, gotLc, tickets] = [
    await hook(r.page, "__pipClinical"), await hook(r.page, "__pipAdmin"),
    await hook(r.page, "__pipOps"), await hook(r.page, "__pipFront"),
    await hook(r.page, "__pipLifecycle"), await hook(r.page, "__pipTickets")];
  const t = await text(r.page);
  check("D-W4", "every record duplicated x2 in clinical/admin: counts = seed, ids unique",
    cl.records.length === seeds.clinical.records.length && uniq(cl.records.map((x) => x.id)) &&
    ad.records.length === seeds.admin.records.length && uniq(ad.records.map((x) => x.id)),
    `clinical ${cl.records.length}/${seeds.clinical.records.length} admin ${ad.records.length}/${seeds.admin.records.length}`);
  check("D-W4", "ops records/consents/preferences duplicated x2: counts = seed, ids unique",
    ops.records.length === seeds.ops.records.length && uniq(ops.records.map((x) => x.id)) &&
    ops.consents.length === seeds.ops.consents.length &&
    ops.preferences.length === seeds.ops.preferences.length,
    `ops ${ops.records.length} consents ${ops.consents.length} prefs ${ops.preferences.length}`);
  check("D-W4", "front records duplicated x2: count = seed; board summary not double-counted",
    fr.records.length === seeds.front.records.length && uniq(fr.records.map((x) => x.id)) &&
    /4 recalls due/.test(t) && /1 opted out/.test(t),
    `front ${fr.records.length}/${seeds.front.records.length}`);
  check("D-W4", "lifecycle all lists duplicated x2: counts = seed, ids unique",
    gotLc.appointments.length === lc.appointments.length &&
    gotLc.waitlist.length === lc.waitlist.length &&
    gotLc.offers.length === lc.offers.length &&
    gotLc.reminders.length === lc.reminders.length &&
    uniq(gotLc.appointments.map((x) => x.id)),
    `appt ${gotLc.appointments.length} wl ${gotLc.waitlist.length} offers ${gotLc.offers.length} rem ${gotLc.reminders.length}`);
  check("D-W4", "tickets duplicated x2 collapse to one; zero errors overall",
    tickets.filter((x) => x.id === "PIP-9001").length === 1 && r.errors.length === 0,
    r.errors.join(";"));
  await r.ctx.close();
}

/* ============ D-W5 landing copy audit + boundary + responsive ============ */
{
  const r = await freshPage();
  const t = await text(r.page);
  const ids = await r.page.evaluate(() =>
    ["demo", "tickets", "how-it-works", "dashboard", "industries", "features"]
      .map((id) => !!document.getElementById(id)));
  const cardInputs = await r.page.evaluate(() =>
    document.querySelectorAll("input[autocomplete*='cc-'], input[name*='card' i]").length);
  check("D-W5", "landing: no templates/best-practices/pricing/trial/HIPAA/PHIPA claims",
    !/templates and best practices/i.test(t) && !/best practices/i.test(t) &&
    !/\$\d+\s*\/\s*(mo|month)/i.test(t) && !/free trial/i.test(t) &&
    !/HIPAA|PHIPA/i.test(t));
  check("D-W5", "landing: simulated + example-business labelling present, new tile copy present",
    /Simulated demo/.test(t) && /Example businesses/.test(t) &&
    /clinic-first, with settings that adapt PIP/.test(t) && /no real calls, synthetic data only/i.test(t));
  check("D-W5", "feature-tile link targets all exist (demo/tickets/how-it-works/dashboard/industries/features)",
    ids.every(Boolean), ids.join(","));
  check("boundary", "no card-detail inputs anywhere on landing", cardInputs === 0);
  check("boundary", "zero console/page errors on clean load", r.errors.length === 0, r.errors.join(";"));
  await r.ctx.close();
}
for (const w of [390, 834, 1440]) {
  const r = await freshPage({}, { viewport: { width: w, height: 900 } });
  const overflow = await r.page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check("responsive", `${w}px zero horizontal overflow, zero errors`,
    overflow <= 0 && r.errors.length === 0, `overflow=${overflow} errs=${r.errors.join(";")}`);
  await r.ctx.close();
}

await browser.close();
const fails = results.filter((r) => !r.ok);
console.log(`\nTOTAL ${results.length - fails.length}/${results.length} PASS`);
for (const f of fails) console.log(`FAILED [${f.grp}] ${f.n}`);
process.exit(fails.length ? 1 : 0);
