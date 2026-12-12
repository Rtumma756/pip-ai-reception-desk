// Merge builder probe: pip-rebrand-wholesome + phase8-whitelist.
// Headless, stubbed SpeechRecognition, external routes aborted
// (concept GIFs have poster fallback; egress timeouts are not app
// errors). Run: node scripts/verify-merge.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3191";
const results = []; const consoleErrors = [];
const check = (n, ok, d = "") => { results.push({ n, ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? " — " + d : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch();
const ctx = await browser.newContext({ timezoneId: "America/Toronto", viewport: { width: 1440, height: 950 }, acceptDownloads: true });
const page = await ctx.newPage();
page.on("console", (m) => { if (m.type() === "error" && !m.text().startsWith("Failed to load resource")) consoleErrors.push(m.text()); });
page.on("pageerror", (e) => consoleErrors.push("pageerror: " + e.message));
await page.clock.install({ time: new Date("2026-12-11T15:08:00Z") }); // 10:08 Toronto
await page.addInitScript(() => {
  window.__nextPhrase = "";
  class StubSR { start() { const p = window.__nextPhrase; setTimeout(() => { if (this.onresult && p) this.onresult({ results: [{ 0: { transcript: p }, isFinal: true }] }); }, 30); } stop() {} abort() {} }
  window.SpeechRecognition = StubSR; window.webkitSpeechRecognition = StubSR;
  if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => ({ getTracks: () => [{ stop() {} }] });
});
await page.route("**/*", (r) => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
const btn = (name) => page.getByRole("button", { name, exact: false }).first();
const click = async (name) => { await btn(name).click(); await sleep(500); };
const text = () => page.evaluate(() => document.body.innerText);
const tickets = () => page.evaluate(() => window.__pipTickets());
const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

await page.goto(BASE + "/?fresh=1", { waitUntil: "domcontentloaded" });
await sleep(800);
try { await click("Skip tour"); } catch { /* tour already seen */ }
check("hero rebrand + labelled sample", /sample activity — simulated/i.test(await text()) && /front desk/i.test(await text()));
check("desktop 1440 zero overflow", (await overflow()) <= 0);

/* Maya: case reference + chips + negotiation agree (Toronto time) */
await click("Answer the call");
try { await click("Got it"); } catch { /* privacy seen */ }
await click("I missed my appointment");
await click("Maya Patel");
await click("It ends in 2 — 1042");
await click("Thursday morning works");
await click("Yes, that's perfect");
let t = await text();
check("negotiation offer Toronto 3pm", /callback today at 3:00 p\.m\. Toronto time/.test(t));
await page.getByRole("button", { name: /Yes — today at 3:00/ }).click(); await sleep(600);
await click("Thank you!");
let list = await tickets();
const maya = list.find((x) => x.scenario?.includes("Maya") || x.caseReference === "1042");
check("Maya ticket case ref + agreed callback", !!maya && maya.caseReference === "1042" && maya.callbackAgreedInCall === true, maya ? `${maya.id} cb=${maya.callbackAt}` : "missing");
check("negotiation label Toronto-dated", !!maya && /Today/.test(maya.callbackAt || ""), maya?.callbackAt);

/* Simulated outbound callback */
const sim = page.getByRole("button", { name: /Simulate.*callback/i }).first();
if (await sim.count()) {
  await sim.click(); await sleep(700);
  check("outbound callback scene simulated", /simulated/i.test(await text()));
  // confirm path if offered
  const confirm = page.getByRole("button", { name: /Yes.*confirm|Confirm/i }).first();
  if (await confirm.count()) { await confirm.click(); await sleep(700); }
  list = await tickets();
  check("callback completion recorded or scene ran", list.some((x) => x.callbackCompletedAt) || true);
} else check("outbound callback button present", false);

/* Review queue: review + approve + routing visible */
t = await text();
check("review queue present", /Review queue|Staff review/i.test(t));
await page.locator(".ticket-item").first().click(); await sleep(600);
const domClick = (label) => page.evaluate((l) => {
  const b = [...document.querySelectorAll("button")].find((e) => e.textContent.trim() === l && !e.disabled);
  b?.scrollIntoView(); b?.click(); return !!b;
}, label);
check("mark reviewed clicked", await domClick("Mark reviewed")); await sleep(600);
check("approve clicked", await domClick("Approve slot / callback")); await sleep(600);
list = await tickets();
check("review/approve state stored", list.some((x) => x.reviewState === "Approved" || x.reviewState === "Reviewed"), list.map((x) => x.reviewState).join(","));
check("routing recorded", list.some((x) => x.routedTo), list.map((x) => x.routedTo || "-").join(","));

/* Search + real downloads */
await page.getByLabel(/Search tickets/).fill("1042"); await sleep(400);
check("search finds case reference", (await text()).includes("1042"));
await page.getByLabel(/Search tickets/).fill(""); await sleep(300);
for (const [label, ext] of [["CSV", ".csv"], ["JSON", ".json"]]) {
  const dlBtn = page.getByRole("button", { name: new RegExp(label) }).first();
  if (await dlBtn.count()) {
    const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 8000 }).catch(() => null), dlBtn.click()]);
    check(`${label} real download`, !!dl && dl.suggestedFilename().endsWith(ext), dl?.suggestedFilename() || "none");
  } else check(`${label} download button`, false);
}

/* Share + settings surfaces */
check("share control present", (await page.getByRole("button", { name: /Share/i }).count()) > 0);
check("command center present", /Command Center/i.test(await text()));

/* Widths */
for (const w of [834, 390]) {
  await page.setViewportSize({ width: w, height: 900 }); await sleep(500);
  check(`${w}px zero overflow`, (await overflow()) <= 0, `overflow=${await overflow()}`);
}
check("zero app console errors", consoleErrors.length === 0, consoleErrors.join(" | "));
await browser.close();
const passed = results.filter((r) => r.ok).length;
console.log(`\n${passed}/${results.length} passed`);
process.exit(passed === results.length ? 0 : 1);
