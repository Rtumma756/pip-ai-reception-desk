// Headless builder verification for the PIP rebrand (docs/REBRAND.md).
// Run: node scripts/verify-rebrand.mjs [baseUrl]  (default http://localhost:3100)
// Uses the shared Playwright install at ~/workspace/.pwtest.
// Headless has no mic/speakers: voice is judged via transcript/timer/
// waveform state only, never claimed as heard.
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

const browser = await chromium.launch();
const context = await browser.newContext({
  permissions: ["clipboard-read", "clipboard-write"],
  viewport: { width: 1280, height: 900 },
});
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

await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
await dismissTour(page);
await sleep(600);

const bodyText = await page.evaluate(() => document.body.innerText);
check("hero H1", bodyText.includes("Your AI Receptionist. Your Complete") && bodyText.includes("Business Operations."));
check("brand lockup", bodyText.includes("AI FRONT DESK & CONTACT CENTER"));
check("eyebrow + simulated qualifier", bodyText.includes("The AI Front Desk & Contact Center Platform") && bodyText.includes("Simulated demo"));
check("lede", bodyText.includes("From the first hello to the final resolution"));
check("checklist 6", ["24/7 call answering","Bookings & scheduling","Callback phone captured (simulated)","Human handoff when needed","Every callback tied to its ticket","Built for any service business"].every((t) => bodyText.includes(t)));
check("tagline once in hero", (bodyText.match(/Every conversation\. Every customer\. Taken care of\./g) || []).length === 1);
check("hero note simulated + Maplewood", bodyText.includes("Simulated demo for Maplewood Family Clinic"));
check("no Voxa/ReceptionAI/trial/pricing/login", !/Voxa|ReceptionAI|free trial|Pricing|Log in/i.test(bodyText));
check("phone capture claim labelled simulated (Phase 9)", bodyText.includes("Callback phone captured (simulated)"));
check("mascot SVG present", await page.locator(".mascot-svg").count() === 1);
check("speech bubble", bodyText.includes("Hi! I’m PIP."));
check("sample activity labelled (empty store)", /sample activity — simulated/i.test(bodyText));
check("4 sample cards", await page.locator(".activity-card").count() === 4);
check("industries examples labelled", bodyText.includes("Built for service businesses like") && bodyText.includes("Example businesses") && bodyText.includes("HealthPlus") && bodyText.includes("Oakwood"));
check("no trusted-by", !/trusted by/i.test(bodyText));
const featureHrefs = await page.locator(".feature-tile").evaluateAll((els) => els.map((e) => e.getAttribute("href")));
check("6 feature tiles link to proof sections", featureHrefs.length === 6 && featureHrefs.every((h) => h && h.startsWith("#")), featureHrefs.join(","));
const navText = await page.locator(".nav").innerText();
check("nav anchors + CTA", ["How it works","PIP’s moods","Live demo","Tickets","Command Center","Try the live demo"].every((t) => navText.includes(t)), navText.replace(/\n/g, " | "));
const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
check("light page background", bg === "rgb(247, 250, 255)", bg);
await page.screenshot({ path: "/tmp/pip-rebrand-desktop.png" });

// mood switch drives mascot expression label
await page.getByRole("button", { name: /Delighted/ }).first().click();
await sleep(300);
const mascotLabel = await page.locator(".mascot-svg").getAttribute("aria-label");
check("mood switch -> mascot Delighted", (mascotLabel || "").includes("Delighted"), mascotLabel || "");

// ---- run Maya scenario end to end (tap replies) ----
await page.locator("#demo").scrollIntoViewIfNeeded();
await page.getByRole("button", { name: /Answer/ }).first().click();
await sleep(800);
let guard = 0;
while (guard++ < 14) {
  const chips = page.locator(".call-panel .choices .chip");
  const n = await chips.count();
  const text = await page.locator(".call-panel").innerText().catch(() => "");
  if (/Call ended|all set|booked/i.test(text) && n === 0) break;
  if (n === 0) { await sleep(700); continue; }
  // prefer a booking-ish reply, else first
  let clicked = false;
  for (let i = 0; i < n; i++) {
    const t = await chips.nth(i).innerText();
    if (/Thursday|Wednesday|10:|2:|yes|Yes|confirm|Confirm/i.test(t)) { await chips.nth(i).click(); clicked = true; break; }
  }
  if (!clicked) await chips.first().click();
  await sleep(900);
}
await sleep(1000);
const tickets = await page.evaluate(() => window.__pipTickets ? window.__pipTickets() : []);
check("scenario filed ticket(s)", tickets.length >= 1, JSON.stringify(tickets.map((t) => [t.id, t.status, t.slot])));
const afterText = await page.evaluate(() => document.body.innerText);
check("activity cards now real (sample label gone)", !/sample activity/i.test(afterText) && /live activity — simulated demo/i.test(afterText));
const cardTitles = await page.locator(".activity-card b").allInnerTexts();
check("activity cards derive from store", cardTitles.length >= 2 && cardTitles.length <= 4, cardTitles.join(" | "));
const cardDetails = await page.locator(".activity-card small").allInnerTexts();
check("activity card references ticket", cardDetails.some((d) => d.includes(tickets[0].id)), cardDetails.join(" | "));

// ---- Command Center figures vs store ----
await page.locator("#dashboard").scrollIntoViewIfNeeded();
await sleep(500);
const cc = await page.locator("#dashboard").innerText();
check("Command Center header + simulated AI pill", cc.includes("Command Center") && cc.includes("Simulated — AI online") && cc.includes("Your front desk and contact center at a glance."));
const statNums = await page.locator("#dashboard .cc-stats .stat-num").allInnerTexts();
const today = tickets.filter((t) => t.createdAt && new Date(t.createdAt).toDateString() === new Date().toDateString()).length;
check("Calls Today matches store", Number(statNums[0]) === today, `ui=${statNums[0]} store=${today}`);
const completed = tickets.filter((t) => ["Resolved", "Cancelled"].includes(t.status));
const aiRes = completed.filter((t) => !t.needsHuman).length;
const expectPct = completed.length === 0 ? "—" : `${Math.round((aiRes / completed.length) * 100)}%`;
check("AI Resolved matches store definition", statNums[1] === expectPct, `ui=${statNums[1]} expect=${expectPct}`);
const appts = tickets.filter((t) => t.slot && t.slot !== "—" && !t.slot.startsWith("Cancelled") && t.status !== "Cancelled").length;
check("Appointments matches store", Number(statNums[2]) === appts, `ui=${statNums[2]} store=${appts}`);
check("Needs Attention present", /^\d+$/.test(statNums[3] || ""), statNums[3]);
check("Live Conversations + Call Activity", cc.includes("Live Conversations") && cc.includes("Call Activity"));
const srChart = await page.locator("#dashboard .sr-only").innerText().catch(() => "");
check("chart aria summary", srChart.includes("Call activity, tickets filed per day"), srChart.slice(0, 90));
check("history/search/export/profile survive", cc.includes("Call history") && cc.includes("Download CSV") && cc.includes("Download JSON") && cc.includes("Business profile"));
const csv = await page.evaluate(() => window.__pipExportCsv());
check("CSV export contains ticket", csv.includes(tickets[0].id));
await page.screenshot({ path: "/tmp/pip-rebrand-cc.png" });

// live conversation click opens ticket detail
const liveBtn = page.locator("#dashboard .live-conv").first();
if (await liveBtn.count()) {
  await liveBtn.click();
  await sleep(800);
  const detail = await page.locator("#tickets").innerText();
  check("live conversation click opens ticket", detail.includes(tickets[0].id));
}

// ---- clear tickets -> sample cards return ----
await page.locator("#tickets").scrollIntoViewIfNeeded();
const clearBtn = page.getByRole("button", { name: /Clear saved tickets/ });
if (await clearBtn.count()) {
  await clearBtn.first().click();
  await sleep(800);
  const t2 = await page.evaluate(() => document.body.innerText);
  check("clear -> labelled sample cards return", /sample activity — simulated/i.test(t2));
  const cc2 = await page.locator("#dashboard").innerText();
  check("clear -> AI Resolved honest dash", cc2.includes("No completed calls yet"));
}

// ---- 390px overflow + reduced motion ----
const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
const mp = await mobile.newPage();
await mp.goto(BASE + "/", { waitUntil: "domcontentloaded" });
await dismissTour(mp);
await sleep(600);
const overflow = await mp.evaluate(() => ({
  doc: document.documentElement.scrollWidth,
  win: window.innerWidth,
  body: document.body.scrollWidth,
}));
check("390px zero overflow", overflow.doc <= 390 && overflow.body <= 390, JSON.stringify(overflow));
const anim = await mp.evaluate(() => {
  const card = document.querySelector(".activity-card");
  const float = document.querySelector(".mascot-float");
  return {
    card: card ? getComputedStyle(card).animationName : "missing",
    float: float ? getComputedStyle(float).animationName : "missing",
  };
});
check("reduced motion disables float/bob", anim.card === "none" && anim.float === "none", JSON.stringify(anim));
await mp.screenshot({ path: "/tmp/pip-rebrand-390.png" });
await mp.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await sleep(600);
const overflow2 = await mp.evaluate(() => document.documentElement.scrollWidth);
check("390px zero overflow at page bottom", overflow2 <= 390, String(overflow2));

const appErrors = consoleErrors.filter((e) => !/Failed to load resource/.test(e));
check("zero app console/page errors (GIF network failures excluded — poster fallback covers them)", appErrors.length === 0, appErrors.slice(0, 3).join(" ;; "));
console.log("NOTE resource-load failures (concept GIFs, poster fallback):", consoleErrors.length - appErrors.length);
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} PASS`);
await browser.close();
process.exit(failed.length ? 1 : 0);
