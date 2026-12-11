// Phase 8 D-9 fix-round builder probe: broad negation battery
// (verb/filler-mediated, trailing, bare-no, unseen phrasings) +
// D-8 regression matrix across every voice beat. Headless, stubbed clock + stubbed
// SpeechRecognition/getUserMedia — no mic, real audio never claimed.
// Run: node scripts/verify-phase8-d9-fixround.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3109";
const results = [];
const consoleErrors = [];
function check(name, ok, detail = "") {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`);
}
const browser = await chromium.launch();

async function newPage({ fixed = "2026-12-11T15:08:00Z", seed = null, width = 1280 } = {}) {
  const ctx = await browser.newContext({ timezoneId: "America/Toronto", viewport: { width, height: 900 } });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
  page.on("pageerror", (e) => consoleErrors.push("pageerror: " + e.message));
  await page.clock.install({ time: new Date(fixed) });
  await page.addInitScript((s) => {
    localStorage.setItem("pip-tour-seen-v1", "1");
    if (s) localStorage.setItem("pip-tickets-v1", JSON.stringify(s));
    // Stubbed recognition: each start() emits window.__nextPhrase once.
    window.__nextPhrase = "";
    class StubSR {
      start() {
        const phrase = window.__nextPhrase;
        setTimeout(() => {
          if (this.onresult && phrase)
            this.onresult({ results: [{ 0: { transcript: phrase }, isFinal: true }] });
        }, 30);
      }
      stop() {}
      abort() {}
    }
    window.SpeechRecognition = StubSR;
    window.webkitSpeechRecognition = StubSR;
    if (navigator.mediaDevices)
      navigator.mediaDevices.getUserMedia = async () => ({ getTracks: () => [{ stop() {} }] });
  }, seed);
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  return { ctx, page };
}
const tickets = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("pip-tickets-v1") || "[]"));
const match = (page, spoken) => page.evaluate((s) => window.__pipMatchSpeech(s), spoken);
async function matrix(page, label, cases, classify) {
  for (const [spoken, want] of cases) {
    const got = await match(page, spoken);
    const kind = classify(got);
    check(`${label} "${spoken}" -> ${want}`, kind === want, `got ${JSON.stringify(got)}`);
  }
}
const negKind = (got) =>
  got === null ? null : got.startsWith("Yes") ? "agree" : got.startsWith("No callback") ? "decline" : "alt";
async function speak(page, phrase) {
  await page.evaluate((p) => { window.__nextPhrase = p; }, phrase);
  const mic = page.locator(".mic-btn").last();
  const label = await mic.innerText();
  if (/Listening/.test(label)) { await mic.click(); await page.waitForTimeout(150); }
  await mic.click();
  await page.waitForTimeout(450);
}
async function mayaToNegotiation(page) {
  await page.getByRole("button", { name: "Answer the call" }).click();
  for (const name of ["I missed my appointment", "Maya Patel", "It ends in 2 — 1042", "Thursday morning works", "Yes, that's perfect"])
    await page.getByRole("button", { name, exact: true }).click();
  await page.waitForTimeout(300);
}

/* ---- A: Maya journey — other-beat audit matrices en route ---- */
{
  const { ctx, page } = await newPage({});
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.waitForTimeout(250);
  const labelKind = (got) => got;
  await matrix(page, "intent", [
    ["I missed my appointment", "I missed my appointment"],
    ["I need to rebook", "I need to rebook"],
    ["I didn't miss my appointment, I need to rebook", "I need to rebook"],
    ["don't rebook", null],
    ["not missed", null],
    ["can't rebook", null],
    ["rebook doesn't work", null],
    ["not missed, rebook", "I need to rebook"],
  ], labelKind);
  await page.getByRole("button", { name: "I missed my appointment", exact: true }).click();
  await matrix(page, "name", [
    ["Maya Patel", "Maya Patel"],
    ["It's Maya Patel", "It's Maya Patel"],
    ["not Maya Patel", null],
    ["I'm not Maya", null],
    ["I can't be Maya", null],
    ["Maya doesn't work", null],
  ], labelKind);
  await page.getByRole("button", { name: "Maya Patel", exact: true }).click();
  await matrix(page, "case-ref", [
    ["two", "It ends in 2 — 1042"],
    ["1043", "It ends in 3 — 1043"],
    ["it ends in three", "It ends in 3 — 1043"],
    ["not 1042", null],
    ["don't pick 1042", null],
    ["not two", null],
    ["not 1042, it ends in three", "It ends in 3 — 1043"],
    ["it ends in two, not three", "It ends in 2 — 1042"],
    ["1042 or 1043", null],
    ["can't pick 1042", null],
    ["1042 doesn't work", null],
    ["two doesn't work", null],
    ["1042 is no good", null],
    ["can't pick 1042, it ends in three", "It ends in 3 — 1043"],
  ], labelKind);
  await page.getByRole("button", { name: "It ends in 2 — 1042", exact: true }).click();
  await matrix(page, "slot", [
    ["Thursday morning", "Thursday morning works"],
    ["Thursday afternoon", "Thursday afternoon"],
    ["something sooner", "I need something sooner"],
    ["not Thursday morning", null],
    ["don't do Thursday morning", null],
    ["not Wednesday", null],
    ["not sooner", null],
    ["not Thursday morning, Thursday afternoon instead", "Thursday afternoon"],
    ["no, Thursday morning instead", "Thursday morning works"],
    ["Thursday morning or afternoon", null],
    ["not two, ten thirty", "Thursday morning works"],
    ["don't book Thursday morning", null],
    ["Thursday morning doesn't work", null],
    ["can't make Thursday morning", null],
    ["won't do Thursday afternoon", null],
    ["no Thursday morning", null],
    ["not in the morning", null],
    ["morning is no good", null],
    ["two is no good, ten thirty", "Thursday morning works"],
    ["not morning, Thursday afternoon", "Thursday afternoon"],
    ["Thursday morning doesn't work, Thursday afternoon", "Thursday afternoon"],
    ["don't book Thursday morning, book Thursday afternoon", "Thursday afternoon"],
    ["not Thursday, Thursday afternoon", null],
    ["not morning, Thursday morning", null],
    ["never Wednesday", null],
    ["Wednesday is no good, Thursday morning", "Thursday morning works"],
    ["no sooner", null],
    ["can't do sooner, Thursday morning", "Thursday morning works"],
    ["maybe Thursday morning", null],
    ["not happy Thursday morning", null],
    ["can't wait Thursday morning", "Thursday morning works"],
  ], labelKind);
  await page.getByRole("button", { name: "Thursday morning works", exact: true }).click();
  await matrix(page, "confirm", [
    ["yes, that's perfect", "Yes, that's perfect"],
    ["yes, please book it", "Yes — please book it"],
    ["don't book it", null],
    ["please don't book it", null],
    ["not perfect", null],
    ["that's not perfect", null],
    ["not sure", null],
    ["book it doesn't work", null],
    ["yes doesn't work", null],
    ["can't book it", null],
    ["won't book it", null],
    ["perfect doesn't work", null],
  ], labelKind);
  await page.getByRole("button", { name: "Yes, that's perfect", exact: true }).click();
  await page.waitForTimeout(300);

  /* ---- B: negotiation today-3pm offer matrix (D-8 + D-1) ---- */
  await matrix(page, "neg-today", [
    // D-8 defect phrases
    ["don't add it", "decline"],
    ["not perfect", null],
    ["no, tomorrow morning instead", "alt"],
    // clear declines
    ["do not add it", "decline"],
    ["no callback", "decline"],
    ["no callback needed, thanks", "decline"],
    ["don't call me", "decline"],
    ["no thanks", "decline"],
    ["no thank you", "decline"],
    ["I don't need a callback", "decline"],
    ["not needed", "decline"],
    ["skip it", "decline"],
    ["no", "decline"],
    // ambiguous negations clarify
    ["not really", null],
    ["not good", null],
    ["not today", null],
    ["not tomorrow", null],
    ["that doesn't work", null],
    ["not sure", null],
    ["don't know", null],
    ["no, not today", null],
    ["no, tomorrow", null],
    ["never", null],
    // explicit counter-offers pick the exact alternative
    ["tomorrow morning instead", "alt"],
    ["make it tomorrow at 10", "alt"],
    ["tomorrow 10 a.m.", "alt"],
    ["yes but tomorrow morning", "alt"],
    ["not today, tomorrow morning", "alt"],
    ["tomorrow at ten", "alt"],
    ["ten", "alt"],
    ["morning", "alt"],
    // contradictory / ambiguous combos clarify
    ["don't add it tomorrow morning", null],
    ["no callback, tomorrow morning instead", null],
    ["not tomorrow, tomorrow morning", null],
    ["tomorrow morning at three", null],
    ["today at ten", null],
    ["tomorrow afternoon", null],
    ["tomorrow at three", null],
    ["today or tomorrow", null],
    // D-1 preservation + exact answers
    ["tomorrow", null],
    ["today", null],
    ["yes tomorrow", null],
    ["today at four", null],
    ["yes", "agree"],
    ["yes, today at 3:00 p.m. works for me", "agree"],
    ["could we do tomorrow at 10:00 a.m. instead", "alt"],
    ["today at three", "agree"],
    ["three", "agree"],
    ["afternoon", "agree"],
    ["that's perfect", "agree"],
    ["please add it", "agree"],
    ["no problem", "agree"],
    ["not in the morning", null],
    ["no ten", null],
    ["don't do tomorrow morning", null],
    ["ten is no good", null],
    ["no three", null],
    ["no today at three", null],
    ["today at three doesn't work", null],
    ["three is no good", null],
    ["can't make it today at three", null],
    ["won't do tomorrow morning", null],
    ["never at ten", null],
    ["morning won't work", null],
    ["afternoon is no good", null],
    ["maybe tomorrow morning", null],
    ["not sure tomorrow morning", null],
    ["not happy tomorrow morning", null],
    ["not in the morning, afternoon", "agree"],
    ["ten is no good, three", "agree"],
    ["no ten, three", "agree"],
    ["today at three doesn't work, tomorrow at ten", "alt"],
    ["can't make today at three, tomorrow at ten instead", "alt"],
    ["not tomorrow morning, today at three", "agree"],
    ["tomorrow morning won't work, today at three", "agree"],
    ["no way tomorrow morning, today at three", "agree"],
    ["can't wait tomorrow morning", "alt"],
    ["no doubt tomorrow morning", "alt"],
  ], negKind);

  /* ---- C: voice integration — ambiguous stays, counter-offer lands ---- */
  const before = await tickets(page);
  await speak(page, "today at three doesn't work");
  let body0 = await page.locator("body").innerText();
  check("voice D-9 'today at three doesn't work' beat stays + clarify", body0.includes("Would a callback today at 3:00 p.m.") && /didn't match/.test(body0));
  await speak(page, "not perfect");
  let body = await page.locator("body").innerText();
  check("voice 'not perfect' beat stays + clarify", body.includes("Would a callback today at 3:00 p.m.") && /didn't match/.test(body));
  let ts = await tickets(page);
  check("voice 'not perfect' no callback/status change",
    JSON.stringify(ts.map(t => [t.status, t.callbackAt ?? null])) === JSON.stringify(before.map(t => [t.status, t.callbackAt ?? null])),
    JSON.stringify(ts.map(t => [t.status, t.callbackAt])));
  await speak(page, "no, tomorrow morning instead");
  body = await page.locator("body").innerText();
  check("voice counter-offer agreed line", body.includes("I've added that callback"));
  await page.getByRole("button", { name: "Thank you!", exact: true }).click();
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("voice counter-offer stores tomorrow 10am in-call Scheduled",
    ts.length === 1 && ts[0].callbackAt === "Tomorrow · Sat, Dec 12 · 10:00 AM (morning)" &&
    ts[0].callbackSource === "in-call" && ts[0].status === "Scheduled",
    JSON.stringify(ts.map(t => [t.status, t.callbackAt, t.callbackSource])));
  await ctx.close();
}

/* ---- D: negotiation tomorrow-3pm offer matrix ---- */
{
  const { ctx, page } = await newPage({ fixed: "2026-12-11T21:00:00Z" }); // 16:00 EST
  await mayaToNegotiation(page);
  const body = await page.locator("body").innerText();
  check("tomorrow offer shown", body.includes("callback tomorrow at 3:00 p.m. Toronto time"));
  await matrix(page, "neg-tomorrow", [
    ["don't add it", "decline"],
    ["not perfect", null],
    ["no, tomorrow at four instead", "alt"],
    ["yes but tomorrow at four", "alt"],
    ["make it tomorrow at 4", "alt"],
    ["not tomorrow", null],
    ["not today", null],
    ["today", null],
    ["tomorrow", null],
    ["yes today", null],
    ["afternoon", null],
    ["tomorrow afternoon", null],
    ["morning", null],
    ["ten", null],
    ["today at three", null],
    ["three", "agree"],
    ["four", "alt"],
    ["tomorrow at three", "agree"],
    ["tomorrow at four", "alt"],
    ["yes", "agree"],
    ["no thanks", "decline"],
    ["don't call me", "decline"],
    ["not tomorrow morning, tomorrow at four", "alt"],
    ["tomorrow at three doesn't work, tomorrow at four", "alt"],
    ["no four", null],
    ["four is no good", null],
    ["can't do tomorrow at four", null],
    ["not in the morning, tomorrow at three", "agree"],
  ], negKind);
  // decline tap regression
  await page.getByRole("button", { name: "No callback needed" }).click();
  await page.getByRole("button", { name: "Thank you!", exact: true }).click();
  await page.waitForTimeout(400);
  const ts = await tickets(page);
  check("decline tap: Resolved, no callback", ts.length === 1 && !ts[0].callbackAt && ts[0].status === "Resolved", JSON.stringify(ts.map(t => t.status)));
  await ctx.close();
}

/* ---- E: clear-decline voice + agree tap ---- */
{
  const { ctx, page } = await newPage({});
  await mayaToNegotiation(page);
  await speak(page, "don't add it");
  const body = await page.locator("body").innerText();
  check("voice \"don't add it\" declined line", body.includes("I won't add a callback"));
  await page.getByRole("button", { name: "Thank you!", exact: true }).click();
  await page.waitForTimeout(400);
  let ts = await tickets(page);
  check("voice decline: Resolved, no callback invented", ts.length === 1 && !ts[0].callbackAt && ts[0].status === "Resolved");
  await ctx.close();
}
{
  const { ctx, page } = await newPage({});
  await mayaToNegotiation(page);
  await page.getByRole("button", { name: /Yes — today at 3:00/ }).click();
  await page.getByRole("button", { name: "Thank you!", exact: true }).click();
  await page.waitForTimeout(400);
  const ts = await tickets(page);
  check("agree tap: today 3pm in-call Scheduled",
    ts.length === 1 && ts[0].callbackAt === "Today · Fri, Dec 11 · 3:00 PM (afternoon)" && ts[0].status === "Scheduled",
    JSON.stringify(ts.map(t => [t.status, t.callbackAt])));
  await ctx.close();
}

/* ---- F: handoff audit ---- */
{
  const { ctx, page } = await newPage({});
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.getByRole("button", { name: "Speak to a person" }).click();
  await page.waitForTimeout(300);
  await matrix(page, "handoff", [
    ["yes, please get someone on the line", "Yes, get someone on the line"],
    ["no, let's keep going", "No, let's keep going"],
    ["don't get someone", "No, let's keep going"],
    ["not a person", "No, let's keep going"],
    ["I don't need a human", "No, let's keep going"],
    ["not sure", null],
    ["please don't", null],
    ["no, get someone", null],
    ["keep going", "No, let's keep going"],
    ["yes", "Yes, get someone on the line"],
    ["can't get someone", "No, let's keep going"],
    ["won't talk to a person", "No, let's keep going"],
    ["someone doesn't help", "No, let's keep going"],
    ["not sure, get someone", null],
    ["no doubt, get someone", "Yes, get someone on the line"],
  ], (g) => g);
  await page.getByRole("button", { name: /No, let's keep going/ }).click();
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("handoff decline continues intake", body.includes("How can I help today"));
  await ctx.close();
}

/* ---- G: Sam move/cancel audit ---- */
{
  const { ctx, page } = await newPage({});
  await page.locator(".scenario-card").nth(2).click();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.getByRole("button", { name: "I need to change my appointment", exact: true }).click();
  await page.getByRole("button", { name: "Sam Rivera", exact: true }).click();
  await page.waitForTimeout(250);
  await matrix(page, "sam-branch", [
    ["move it to Thursday morning", "Move it to Thursday morning"],
    ["cancel it, please", "Cancel it, please"],
    ["don't cancel it", null],
    ["not cancel", null],
    ["don't cancel, Thursday morning", "Move it to Thursday morning"],
    ["not Thursday morning, Thursday afternoon", "Move it to Thursday afternoon"],
    ["don't move it to Thursday afternoon", null],
    ["no cancel, Thursday afternoon", "Move it to Thursday afternoon"],
    ["can't cancel Thursday morning", null],
    ["Thursday afternoon doesn't work", null],
    ["don't book Thursday afternoon", null],
    ["not afternoon, Thursday morning", "Move it to Thursday morning"],
  ], (g) => g);
  await page.getByRole("button", { name: "Cancel it, please", exact: true }).click();
  await page.waitForTimeout(250);
  await matrix(page, "sam-cancel-confirm", [
    ["yes, cancel it", "Yes, cancel it"],
    ["yes, that's right", "Yes, that's right"],
    ["that's not right", null],
    ["don't cancel it", null],
    ["cancel doesn't work", null],
    ["can't cancel it", null],
    ["yes doesn't work", null],
  ], (g) => g);
  await ctx.close();
}

/* ---- H: callback scene audit (stubbed voice, seeded tickets) ---- */
const seedTicket = (over) => ({
  id: "PIP-1001", caller: "Maya Patel", scenario: "Missed appointment",
  need: "Rebook missed appointment", preferred: "Thursday morning",
  slot: "Thursday at 10:30 a.m.", callback: "—", outcome: "Rebooked",
  status: "Scheduled", transcript: [], createdAt: "2026-12-11T14:00:00.000Z",
  callbackAt: "Today · Fri, Dec 11 · 3:00 PM (afternoon)",
  callbackPurpose: "Confirm the rebooked appointment", callbackSource: "in-call",
  callbackAgreedInCall: true, ...over,
});
async function openCallback(page) {
  await page.locator(".ticket-item").first().click();
  await page.waitForTimeout(300);
  await page.getByRole("button", { name: /Simulate callback call/ }).first().click();
  await page.waitForTimeout(400);
}
{
  const { ctx, page } = await newPage({ seed: [seedTicket({})] });
  await openCallback(page);
  await speak(page, "not perfect");
  let body = await page.locator(".callback-scene").innerText();
  check("callback booked 'not perfect' stays, no confirm", /CONNECTED|Connected/.test(body) && /didn't match/.test(body));
  await speak(page, "don't confirm");
  body = await page.locator(".callback-scene").innerText();
  check("callback booked \"don't confirm\" stays", /CONNECTED|Connected/.test(body));
  let ts = await tickets(page);
  check("callback booked negations: still Scheduled, not completed", ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt);
  await speak(page, "don't change it");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("callback booked \"don't change it\" confirms -> Resolved", ts[0].status === "Resolved" && !!ts[0].callbackCompletedAt, ts[0].status);
  await ctx.close();
}
{
  const { ctx, page } = await newPage({ seed: [seedTicket({})] });
  await openCallback(page);
  await speak(page, "that doesn't work");
  await page.waitForTimeout(400);
  const ts = await tickets(page);
  check("callback booked \"that doesn't work\" -> different time, stays Scheduled",
    ts[0].status === "Scheduled" && /different time/.test(ts[0].outcome || ""), JSON.stringify([ts[0].status, ts[0].outcome]));
  await ctx.close();
}
{
  const { ctx, page } = await newPage({ seed: [seedTicket({})] });
  await openCallback(page);
  await speak(page, "no, I need a different time, please");
  await page.waitForTimeout(400);
  const ts = await tickets(page);
  check("callback booked chip reply -> different time, stays Scheduled", ts[0].status === "Scheduled");
  await ctx.close();
}
{
  const { ctx, page } = await newPage({ seed: [seedTicket({})] });
  await openCallback(page);
  await speak(page, "Thursday doesn't work");
  await page.waitForTimeout(400);
  const ts = await tickets(page);
  check("callback booked D-9 'Thursday doesn't work' -> different time, stays Scheduled",
    ts[0].status === "Scheduled" && /different time/.test(ts[0].outcome || ""), JSON.stringify([ts[0].status, ts[0].outcome]));
  await ctx.close();
}
{
  const { ctx, page } = await newPage({ seed: [seedTicket({})] });
  await openCallback(page);
  await speak(page, "change doesn't work");
  await page.waitForTimeout(400);
  const ts = await tickets(page);
  check("callback booked D-9 'change doesn't work' confirms -> Resolved", ts[0].status === "Resolved" && !!ts[0].callbackCompletedAt, ts[0].status);
  await ctx.close();
}
{
  const { ctx, page } = await newPage({ seed: [seedTicket({})] });
  await openCallback(page);
  await speak(page, "can't change it");
  await page.waitForTimeout(400);
  const ts = await tickets(page);
  check("callback booked D-9 'can't change it' confirms -> Resolved", ts[0].status === "Resolved" && !!ts[0].callbackCompletedAt, ts[0].status);
  await ctx.close();
}
{
  const { ctx, page } = await newPage({ seed: [seedTicket({ slot: "—", preferred: "—", outcome: "Message taken" })] });
  await openCallback(page);
  await speak(page, "don't book Thursday");
  let body = await page.locator(".callback-scene").innerText();
  check("callback message \"don't book Thursday\" stays", /CONNECTED|Connected/.test(body));
  await speak(page, "no help needed");
  body = await page.locator(".callback-scene").innerText();
  check("callback message 'no help needed' stays (not help)", /CONNECTED|Connected/.test(body));
  await speak(page, "no");
  body = await page.locator(".callback-scene").innerText();
  check("callback message bare 'no' stays (not help guess)", /CONNECTED|Connected/.test(body));
  for (const phrase of ["Thursday doesn't work", "book Thursday doesn't work", "can't book Thursday", "no Thursday", "help doesn't work"]) {
    await speak(page, phrase);
    body = await page.locator(".callback-scene").innerText();
    check(`callback message D-9 '${phrase}' stays`, /CONNECTED|Connected/.test(body));
  }
  let ts = await tickets(page);
  check("callback message negations: still Scheduled", ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt);
  await speak(page, "I need help with something else");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("callback message help stays Scheduled, team follow-up",
    ts[0].status === "Scheduled" && /team follow-up/.test(JSON.stringify(ts[0])),
    JSON.stringify([ts[0].status, ts[0].outcome]));
  await ctx.close();
}
{
  const { ctx, page } = await newPage({ seed: [seedTicket({ slot: "—", preferred: "—", outcome: "Message taken" })] });
  await openCallback(page);
  await speak(page, "yes, please book me in for Thursday at 10:30 a.m.");
  await page.waitForTimeout(400);
  const ts = await tickets(page);
  check("callback message book reply -> Resolved", ts[0].status === "Resolved", ts[0].status);
  await ctx.close();
}

/* ---- I: 390px + console ---- */
{
  const { ctx, page } = await newPage({ width: 390 });
  await mayaToNegotiation(page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check("390px zero overflow at negotiation", overflow <= 0, String(overflow));
  await ctx.close();
}
const realErrors = consoleErrors.filter((e) => !/pip-demo\.gif|pip-mascot\.gif|Failed to load resource/.test(e));
check("zero in-app console/page errors", realErrors.length === 0, realErrors.join(" ; ").slice(0, 300));

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
await browser.close();
process.exit(failed.length ? 1 : 0);
/* D-10 subclass 1: pronoun-mediated action + value */
const negToday = [
  ["do not book me for ten", null],
  ["don't book me for tomorrow morning", null],
  ["can't book me in for ten", null],
  ["never book me for ten", null],
  ["don't book me for ten, three", AGREE],
  ["can't book me in for ten, tomorrow morning", ALT],
  ["never book me for ten, tomorrow at four", ALT],
  ["do not book me for ten, book me for three", AGREE],
  ["don't move me to three", null],
  ["can't move me today at three", null],
  /* D-10 subclass 2: double negation */
  ["not three, not ten either", null],
  ["no three, no ten", null],
  ["not three and not ten", null],
  ["no three, no ten, four", ALT],
  ["not three, not ten, tomorrow at four", ALT],
  /* D-10 subclass 3: maybe commits */
  ["maybe tomorrow morning instead", null],
  ["maybe but tomorrow morning", null],
  ["maybe four instead", null],
  ["maybe ten", null],
  ["not sure, tomorrow morning instead", null],
  /* D-9 regression spot checks */
  ["not in the morning", null],
  ["today at three doesn't work", null],
  ["not in the morning, afternoon", ALT],
  ["ten is no good, three", AGREE],
  ["no problem, ten", ALT],
  ["can't wait, tomorrow morning", ALT],
];
for (const [said, want] of negToday) check(`neg-today "${said}"`, await match(said), want);

await gotoBeat("slot");
const slot = [
  ["don't book me Thursday morning", null],
  ["don't book me in for Thursday morning", null],
  ["can't move me Thursday morning", null],
  ["don't book me Thursday morning, afternoon", THU_PM],
  ["maybe Thursday morning instead", null],
  ["maybe Thursday morning", null],
  ["don't book Thursday morning", null],
  ["Thursday morning", THU_AM],
  ["no Thursday morning, afternoon", THU_PM],
];
for (const [said, want] of slot) check(`slot "${said}"`, await match(said), want);

await gotoBeat("sam-slot");
const sam = [
  ["don't move me to Thursday afternoon", null],
  ["maybe cancel instead", null],
  ["maybe cancel", null],
  ["no cancel, Thursday afternoon", THU_PM],
  ["cancel", CANCEL],
  ["don't move me to Thursday afternoon, Thursday morning", THU_AM],
];
for (const [said, want] of sam) check(`sam "${said}"`, await match(said), want);

await gotoBeat("case-ref");
const caseref = [
  ["maybe 1042", null],
  ["maybe it ends in two", null],
  ["it ends in two", REF2],
  ["not 1042, 1043", REF3],
];
for (const [said, want] of caseref) check(`case-ref "${said}"`, await match(said), want);

await gotoBeat("handoff");
const handoff = [
  ["don't keep going, get someone", HANDOFF_YES],
  ["can't keep going", HANDOFF_YES],
  ["can't keep going, get someone", HANDOFF_YES],
  ["I can't keep going like this", HANDOFF_YES],
  ["won't keep going, get a person", HANDOFF_YES],
  ["can't wait, get someone", HANDOFF_YES],
  ["didn't say get someone", null],
  ["isn't a person better", null],
  ["can't keep going, don't get someone", null],
  ["keep going", HANDOFF_NO],
  ["don't get someone", HANDOFF_NO],
  ["get someone", HANDOFF_YES],
  ["not sure, get someone", null],
  ["no doubt, get someone", HANDOFF_YES],
];
for (const [said, want] of handoff) check(`handoff "${said}"`, await match(said), want);

await gotoBeat("callback-booked");
const booked = [
  ["different time won't help", CB_CONFIRM],
  ["a different time is no good", CB_CONFIRM],
  ["didn't say change", null],
  ["maybe change it", null],
  ["maybe Thursday", null],
  ["Thursday doesn't work", CB_CHANGE],
  ["don't change it", CB_CONFIRM],
  ["yes, Thursday works", CB_CONFIRM],
];
for (const [said, want] of booked) check(`callback-booked "${said}"`, await match(said), want);

await gotoBeat("callback-message");
const message = [
  ["maybe book Thursday", null],
  ["maybe help", null],
  ["book Thursday", CB_BOOK],
  ["help", CB_HELP],
  ["don't book Thursday, help", CB_HELP],
];
for (const [said, want] of message) check(`callback-message "${said}"`, await match(said), want);

await gotoBeat("intent");
const intent = [
  ["maybe reschedule instead", null],
  ["I missed my appointment", MISSED],
  ["can't rebook", null],
];
for (const [said, want] of intent) check(`intent "${said}"`, await match(said), want);

await browser.close();
console.log(`\nD-10 probe: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
