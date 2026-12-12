// Headless builder verification for the PIP rebrand fix round
// (independent QA D1/D2/D3, docs/QA-REPORT-REBRAND-INDEPENDENT.md).
// Run: node scripts/verify-rebrand-fixround.mjs [baseUrl]
// Uses the shared Playwright install at ~/workspace/.pwtest.
// Headless has no mic/speakers: calls are driven by tap replies only.
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");

const BASE = process.argv[2] || "http://localhost:3100";
const results = [];
const consoleErrors = [];
function check(name, ok, detail = "") {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* WCAG contrast from computed rgb()/rgba() strings. */
function parseRgb(s) {
  const m = s.match(/rgba?\(([^)]+)\)/);
  const parts = m[1].split(",").map((x) => parseFloat(x));
  return { r: parts[0], g: parts[1], b: parts[2], a: parts[3] ?? 1 };
}
function luminance({ r, g, b }) {
  const f = (c) => {
    c /= 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function contrast(fg, bg) {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}
function composite(fg, bg) {
  return {
    r: fg.a * fg.r + (1 - fg.a) * bg.r,
    g: fg.a * fg.g + (1 - fg.a) * bg.g,
    b: fg.a * fg.b + (1 - fg.a) * bg.b,
    a: 1,
  };
}
const hex = (h) => ({
  r: parseInt(h.slice(0, 2), 16),
  g: parseInt(h.slice(2, 4), 16),
  b: parseInt(h.slice(4, 6), 16),
  a: 1,
});

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
page.on("console", (m) => {
  if (m.type() === "error") consoleErrors.push(m.text());
});
page.on("pageerror", (e) => consoleErrors.push("pageerror: " + e.message));

async function dismissTour(p) {
  const skip = p.getByRole("button", { name: "Skip tour" });
  try {
    await skip.waitFor({ state: "visible", timeout: 8000 });
    await skip.click();
    await p.locator(".tour-overlay").waitFor({ state: "detached", timeout: 5000 });
  } catch { /* no tour */ }
}

const cardTitles = () => page.locator(".activity-card b").allInnerTexts();
const cardDetails = () => page.locator(".activity-card small").allInnerTexts();
const tickets = () => page.evaluate(() => window.__pipTickets());

async function clickChip(scope, pattern) {
  const chips = page.locator(`${scope} .chip`);
  const n = await chips.count();
  for (let i = 0; i < n; i++) {
    if (pattern.test(await chips.nth(i).innerText())) {
      await chips.nth(i).click();
      await sleep(400);
      return true;
    }
  }
  throw new Error(`chip not found: ${pattern} in ${scope}`);
}

async function runCall(scenarioPattern, chipPatterns) {
  await page.locator("#demo").scrollIntoViewIfNeeded();
  await page.locator(".scenario-card", { hasText: scenarioPattern }).first().click();
  await sleep(300);
  await page.getByRole("button", { name: "Answer the call" }).click();
  await sleep(500);
  for (const p of chipPatterns) await clickChip(".call-panel .choices", p);
  await sleep(600);
}

async function backToPicker() {
  await page.locator(".call-panel").getByRole("button", { name: "Try another scenario" }).first().click();
  await sleep(400);
}

async function approveTicket(id, caller) {
  await page.locator("#review-queue").scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: `Review ticket ${id} for ${caller}` }).click();
  await sleep(500);
  await page.locator(".review-panel").getByRole("button", { name: "Mark reviewed" }).click();
  await sleep(400);
  await page.locator(".review-panel").getByRole("button", { name: "Approve slot / callback" }).click();
  await sleep(500);
}

await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
await dismissTour(page);
await sleep(600);

/* ---- sample seed behaviour (unchanged) ---- */
const label0 = await page.locator(".activity-label").innerText();
check("empty store: labelled sample cards", /sample activity — simulated/i.test(label0) && (await cardTitles()).length === 4, label0);
check("empty store: store really empty", (await tickets()).length === 0);

/* ---- D2: moods-strip caption pill contrast ---- */
const pill = await page.evaluate(() => {
  const el = document.querySelector(".mascot-caption .state-pill");
  const cs = getComputedStyle(el);
  return { color: cs.color, backgroundImage: cs.backgroundImage, text: el.textContent.trim() };
});
const pillColor = parseRgb(pill.color);
const d2a = contrast(pillColor, hex("1668e3"));
const d2b = contrast(pillColor, hex("6d4bd8"));
check("D2 caption pill text is white", pill.color === "rgb(255, 255, 255)", `${pill.text}: ${pill.color} on ${pill.backgroundImage}`);
check("D2 caption pill contrast >= 4.5:1 at both gradient ends", d2a >= 4.5 && d2b >= 4.5, `blue ${d2a.toFixed(2)}:1, violet ${d2b.toFixed(2)}:1`);

/* ---- D3: selected mood sublabel contrast ---- */
const mood = await page.evaluate(() => {
  const btn = document.querySelector('.state-btn[aria-pressed="true"]');
  const small = btn.querySelector("small");
  return {
    color: getComputedStyle(small).color,
    btnBg: getComputedStyle(btn).backgroundColor,
    bodyBg: getComputedStyle(document.body).backgroundColor,
    text: small.textContent.trim(),
  };
});
const moodBg = composite(parseRgb(mood.btnBg), parseRgb(mood.bodyBg));
const d3 = contrast(parseRgb(mood.color), moodBg);
check("D3 selected mood sublabel contrast >= 4.5:1", d3 >= 4.5, `"${mood.text}" ${mood.color} on rgb(${Math.round(moodBg.r)},${Math.round(moodBg.g)},${Math.round(moodBg.b)}) = ${d3.toFixed(2)}:1`);

/* ---- Maya call: card sync (regression spot-check) ---- */
await runCall(/Missed appointment/, [
  /I missed my appointment/, /Maya Patel/, /ends in 2/, /Thursday morning/,
  /Yes, that's perfect/, /Yes — .* works/, /Thank you/,
]);
let store = await tickets();
check("Maya ticket filed with in-call callback", store.length === 1 && !!store[0].callbackAt, JSON.stringify(store.map((t) => [t.id, t.status, t.callbackAt])));
let titles = await cardTitles();
check("Maya cards newest-first", JSON.stringify(titles) === JSON.stringify(["Callback Scheduled", "Appointment Booked", "Service Request Created", "Call Answered"]), titles.join(" | "));
const label1 = await page.locator(".activity-label").innerText();
check("live label replaces sample", /live activity — simulated demo/i.test(label1), label1);
check("cards reference Maya ticket", (await cardDetails()).some((d) => d.includes(store[0].id)));

/* ---- approve Maya, then complete the callback: D1 repro (a) ---- */
const mayaId = store[0].id;
await approveTicket(mayaId, "Maya Patel");
titles = await cardTitles();
check("approve Maya: Review Approved on top", titles[0] === "Review Approved", titles.join(" | "));

await page.getByRole("button", { name: `Simulate callback call for ticket ${mayaId}` }).first().click();
await sleep(700);
await clickChip("#callback-scene", /Yes, that time still works/);
await sleep(700);
store = await tickets();
const maya = store.find((t) => t.id === mayaId);
check("callback completed on same ticket", maya.status === "Resolved" && !!maya.callbackCompletedAt && store.length === 1, `${maya.status} completed=${maya.callbackCompletedAt}`);
check("callback completion is newer than approval", Date.parse(maya.callbackCompletedAt) > Date.parse(maya.reviewUpdatedAt), `approved=${maya.reviewUpdatedAt} completed=${maya.callbackCompletedAt}`);
titles = await cardTitles();
check("D1(a) Callback Completed above older Review Approved", titles[0] === "Callback Completed" && titles[1] === "Review Approved", titles.join(" | "));
await page.locator("#callback-scene").getByRole("button", { name: /close/i }).first().click().catch(() => {});
await sleep(400);

/* ---- Command Center figures vs store (regression spot-check) ---- */
await page.locator("#dashboard").scrollIntoViewIfNeeded();
await sleep(500);
const statNums = await page.locator("#dashboard .cc-stats .stat-num").allInnerTexts();
const today = store.filter((t) => t.createdAt && new Date(t.createdAt).toDateString() === new Date().toDateString()).length;
const completed = store.filter((t) => ["Resolved", "Cancelled"].includes(t.status));
const aiRes = completed.filter((t) => !(t.timeline ?? []).some((e) => e.type === "human-handoff")).length;
const expectPct = completed.length === 0 ? "—" : `${Math.round((aiRes / completed.length) * 100)}%`;
const appts = store.filter((t) => t.slot && t.slot !== "—" && !t.slot.startsWith("Cancelled") && t.status !== "Cancelled").length;
check("CC Calls Today matches store", Number(statNums[0]) === today, `ui=${statNums[0]} store=${today}`);
check("CC AI Resolved matches store", statNums[1] === expectPct, `ui=${statNums[1]} expect=${expectPct}`);
check("CC Appointments matches store", Number(statNums[2]) === appts, `ui=${statNums[2]} store=${appts}`);
check("CC Needs Attention present", /^\d+$/.test(statNums[3] || ""), statNums[3]);

/* ---- three more tickets, then approve the older Jordan: D1 repro (b) ---- */
await backToPicker();
await runCall(/New-patient booking/, [
  /book a first visit/, /Jordan Lee/, /check-up — Thursday morning/,
  /Yes, that's perfect/, /No callback needed/, /Thank you/,
]);
await backToPicker();
await runCall(/Reschedule \/ cancel/, [
  /change my appointment/, /Sam Rivera/, /Cancel it, please/, /Yes, cancel it/, /Thank you/,
]);
await backToPicker();
/* handoff Maya */
await page.locator("#demo").scrollIntoViewIfNeeded();
await page.locator(".scenario-card", { hasText: /Missed appointment/ }).first().click();
await sleep(300);
await page.getByRole("button", { name: "Answer the call" }).click();
await sleep(500);
await page.getByRole("button", { name: "Speak to a person" }).click();
await sleep(500);
await clickChip(".call-panel .choices", /Yes, get someone on the line/);
await sleep(700);
store = await tickets();
check("4 scenario tickets + 1 backfill offer, no phantoms", store.length === 5 && store.filter((t) => t.lifecycleKind === "backfill").length === 1, store.map((t) => `${t.id}:${t.caller}:${t.status}`).join(", "));
titles = await cardTitles();
check("handoff newest: Call Transferred on top, max 4", titles[0] === "Call Transferred" && titles.length === 4, titles.join(" | "));

const jordan = store.find((t) => t.caller === "Jordan Lee");
await approveTicket(jordan.id, "Jordan Lee");
titles = await cardTitles();
const details = await cardDetails();
check("D1(b) late approval of older Jordan surfaces on top", titles[0] === "Review Approved" && details[0].includes(jordan.id), titles.map((t, i) => `${t} (${details[i]})`).join(" | "));
check("stack still capped at 4", titles.length === 4, String(titles.length));

/* ---- clear + ?fresh=1 semantics (unchanged) ---- */
await page.locator("#tickets").scrollIntoViewIfNeeded();
await page.getByRole("button", { name: /Clear saved tickets/ }).first().click();
await sleep(700);
check("clear -> labelled sample returns", /sample activity — simulated/i.test(await page.locator(".activity-label").innerText()) && (await tickets()).length === 0);
await page.goto(BASE + "/?fresh=1", { waitUntil: "domcontentloaded" });
await dismissTour(page);
await sleep(600);
check("?fresh=1 -> labelled sample, empty store", /sample activity — simulated/i.test(await page.locator(".activity-label").innerText()) && (await tickets()).length === 0);

/* ---- 390px overflow ---- */
const mobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
const mp = await mobile.newPage();
mp.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
mp.on("pageerror", (e) => consoleErrors.push("pageerror: " + e.message));
await mp.goto(BASE + "/", { waitUntil: "domcontentloaded" });
await dismissTour(mp);
await sleep(600);
const overflow = await mp.evaluate(() => ({
  doc: document.documentElement.scrollWidth,
  body: document.body.scrollWidth,
}));
check("390px zero overflow", overflow.doc <= 390 && overflow.body <= 390, JSON.stringify(overflow));
await mp.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await sleep(500);
check("390px zero overflow at page bottom", (await mp.evaluate(() => document.documentElement.scrollWidth)) <= 390);

const appErrors = consoleErrors.filter((e) => !/Failed to load resource/.test(e));
check("zero app console/page errors (GIF network failures excluded — poster fallback)", appErrors.length === 0, appErrors.slice(0, 3).join(" ;; "));
console.log("NOTE resource-load failures (concept GIFs, poster fallback):", consoleErrors.length - appErrors.length);
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} PASS`);
await browser.close();
process.exit(failed.length ? 1 : 0);
