// Same-store different-patient dedupe supplement (D3).
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3299";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch();
const ctx = await browser.newContext({ timezoneId: "America/Toronto", viewport: { width: 1440, height: 950 } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.clock.install({ time: new Date("2026-12-11T15:08:00Z") });
await page.addInitScript(() => {
  class StubSR { start() {} stop() {} abort() {} }
  window.SpeechRecognition = StubSR; window.webkitSpeechRecognition = StubSR;
  if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => ({ getTracks: () => [{ stop() {} }] });
});
await page.route("**/*", (r) => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
const click = async (name) => { await page.getByRole("button", { name, exact: false }).first().click(); await sleep(450); };
await page.goto(BASE + "/?fresh=1", { waitUntil: "domcontentloaded" }); await sleep(900);
try { await click("Skip tour"); } catch {}
await click("Answer the call"); try { await click("Got it"); } catch {}
const refill = async () => {
  await click("Refill, results or referral"); await click("Prescription refill");
  await click("Sample medication A 10 mg (synthetic)");
  await click("Maplewood Pharmacy (simulated)"); await click("Runs out today");
  await click("Send refill request"); await click("Back to my call");
};
await refill(); // Maya
// switch to Sam scenario in same store
await click("Try another scenario");
await click("Reschedule / cancel");
await click("Answer the call"); try { await click("Got it"); } catch {}
await refill(); // Sam, same med+pharmacy+run-out
const tickets = await page.evaluate(() => window.__pipTickets());
const refills = tickets.filter((x) => x.clinicalKind === "refill");
const ok = refills.length === 2
  && refills.some((x) => x.caller === "Maya Patel")
  && refills.some((x) => x.caller === "Sam Rivera")
  && errors.length === 0;
console.log(`${ok ? "PASS" : "FAIL"}  same-store different patient same med+pharmacy both file — ${refills.map((x) => x.caller + ":" + x.id).join(", ")} errors=${errors.join("|")}`);
console.log(ok ? "1/1 passed" : "0/1 passed");
await browser.close();
process.exit(ok ? 0 : 1);
