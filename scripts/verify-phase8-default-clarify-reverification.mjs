// Independent re-verification probe, default-clarify fix
// round 2 (user Dec 12 ~9:41 a.m. EST ship bar: commit only
// on clear affirmation carrying matching value; defect =
// wrong commit OR clear speech failing to match; exotic
// clarifying phrasings PASS, no new D-class).
// Own unseen phrasings, distinct from the prior independent
// probe. Stubbed SpeechRecognition, headless, no mic claimed.
// Run: node scripts/verify-phase8-default-clarify-reverification.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3173";
const results = []; const consoleErrors = [];
function check(name, ok, detail = "") { results.push({ name, ok }); if (!ok) console.log(`FAIL  ${name}${detail ? " — " + detail : ""}`); }
const browser = await chromium.launch();
async function newPage({ seed = null, width = 1280 } = {}) {
  const ctx = await browser.newContext({ timezoneId: "America/Toronto", viewport: { width, height: 900 } });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
  page.on("pageerror", (e) => consoleErrors.push("pageerror: " + e.message));
  await page.clock.install({ time: new Date("2026-12-11T15:08:00Z") });
  await page.addInitScript((s) => {
    localStorage.setItem("pip-tour-seen-v1", "1");
    if (s) localStorage.setItem("pip-tickets-v1", JSON.stringify(s));
    window.__nextPhrase = "";
    class StubSR { start() { const p = window.__nextPhrase; setTimeout(() => { if (this.onresult && p) this.onresult({ results: [{ 0: { transcript: p }, isFinal: true }] }); }, 30); } stop() {} abort() {} }
    window.SpeechRecognition = StubSR; window.webkitSpeechRecognition = StubSR;
    if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => ({ getTracks: () => [{ stop() {} }] });
  }, seed);
  await page.route("**/*", (r) => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof window.__pipMatchSpeech === "function", null, { timeout: 15000 });
  return { ctx, page };
}
const tickets = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("pip-tickets-v1") || "[]"));
async function speak(page, phrase) {
  await page.evaluate((p) => { window.__nextPhrase = p; }, phrase);
  const mic = page.locator(".mic-btn").last();
  if (/Listening/.test(await mic.innerText())) { await mic.click(); await page.waitForTimeout(150); }
  await mic.click(); await page.waitForTimeout(450);
}
const CASES = []; const seenCase = new Set();
const add = (beat, arr, want, cls) => arr.forEach((s) => { const k = beat + "|" + s + "|" + cls; if (!seenCase.has(k)) { seenCase.add(k); CASES.push([beat, s, want, cls]); } });
const N = (beat, arr, cls = "rejected") => add(beat, arr, null, cls);
const S = (beat, arr) => add(beat, arr, "*", "clear");
const BEATS = ["confirmAM", "confirmPM", "samconfirm", "moveAM", "movePM", "neg", "slot", "handoff"];
const PREFIX = { confirmAM: "yes book it, ", confirmPM: "yes book it, ", samconfirm: "yes cancel it, ", moveAM: "yes move it, ", movePM: "yes move it, ", neg: "today at three, ", slot: "thursday morning, ", handoff: "get someone, " };
const atEveryBeat = (finals, cls = "rejected", skip = {}) => { for (const f of finals) for (const b of BEATS) if (!(skip[f] || []).includes(b)) N(b, [PREFIX[b] + f], b === "handoff" ? "leak" : cls); };

/* ===== (a) FRESH CLEAR BATTERY ===== */
// Fresh heads (not the prior battery's head list) x frames.
const HEADS = ["cool", "nice one", "super", "ideal", "spot on", "grand",
  "smashing", "marvellous", "splendid", "terrific", "ace", "fab",
  "sounds perfect", "that'll do nicely", "works a treat", "happy days",
  "deal", "done deal", "by all means", "yes indeed", "righto",
  "you've got it", "consider it done", "please proceed", "proceed please"];
for (const h of HEADS) {
  S("confirmAM", [`${h}, book it please`, `${h}, thursday morning please`]);
  S("confirmPM", [`${h}, book it please`]);
  S("samconfirm", [`${h}, cancel it please`]);
  S("moveAM", [`${h}, move it to thursday morning please`]);
  S("movePM", [`${h}, move it to thursday afternoon please`]);
}
S("confirmAM", [
  "thursday morning suits me down to the ground",
  "i'm available thursday morning, please book it",
  "i am available at ten thirty thursday, book it",
  "i'm free then, book it", "that slot is perfect for me, book it",
  "ten thirty thursday is perfect, book it",
  "half ten thursday please", "book me for ten thirty thursday",
  "ten thirty in the morning on thursday, book it please",
  "pencil in thursday morning please", "save me thursday morning please",
  "hold thursday morning for me please", "grab thursday morning for me please",
  "i'll take the ten thirty please", "give me ten thirty thursday please",
  "thursday morning will do nicely, book it",
  "book the morning appointment please", "yes, book the ten thirty",
  "please book me at ten thirty on thursday",
  "thursday at ten thirty suits me", "ten thirty suits me fine, book it",
  "i can attend thursday morning, book it please",
  "i will attend thursday at ten thirty, book it",
  "put my name down for thursday morning please",
  "add my name for thursday ten thirty please",
  "book that slot for me please", "take that slot for me please",
  "yes, that slot please", "that appointment please, book it",
  "morning appointment works, book it", "thursday works, book it please",
  "yes, thursday works for me", "ten thirty on thursday works, book it",
  "i'm good for thursday morning, book it",
  "all good for thursday morning, book it please",
  "thursday morning is ideal for me, book it",
  "perfect timing, book thursday morning",
  "yes please, thursday at ten thirty in the morning",
  "book it for thursday morning at ten thirty please",
  "go ahead, thursday morning at ten thirty",
  "yes, go ahead with thursday morning",
  "please go ahead with the ten thirty",
  "sounds perfect, book it", "that'll do nicely, book it",
  "pass on friday, actually yes book thursday morning",
  "no wait, yes book thursday morning please",
  "i can't do friday, thursday morning works, book it",
  "not friday at all, thursday morning please book it",
]);
S("confirmPM", [
  "thursday afternoon suits me down to the ground, book it",
  "i'm available thursday afternoon, please book it",
  "i'm free then, book it", "that slot is perfect for me, book it",
  "two oclock thursday is perfect, book it",
  "book me for two thursday", "pencil in thursday afternoon please",
  "save me thursday afternoon please", "hold thursday afternoon for me please",
  "i'll take the two oclock please", "give me two thursday please",
  "thursday afternoon will do nicely, book it",
  "book the afternoon appointment please", "yes, book the two oclock",
  "please book me at two on thursday", "thursday at two suits me, book it",
  "i can attend thursday afternoon, book it please",
  "put my name down for thursday afternoon please",
  "thursday works, book it please", "two on thursday works, book it",
  "i'm good for thursday afternoon, book it",
  "thursday afternoon is ideal for me, book it",
  "yes please, thursday at two in the afternoon",
  "go ahead, thursday afternoon at two",
  "yes, go ahead with thursday afternoon",
  "no wait, yes book thursday afternoon please",
]);
S("samconfirm", [
  "please scrap my friday appointment", "scrap my friday appointment please",
  "ditch my friday appointment please", "bin my friday appointment please",
  "wipe friday from the diary please", "take friday off my schedule please",
  "remove me from friday eleven please", "i need to cancel friday eleven",
  "calling to cancel friday please", "please cancel me out of friday",
  "unbook friday please", "cancel my booking friday please",
  "i have to cancel friday, sorry", "sorry, i must cancel friday",
  "friday eleven needs cancelling please",
  "please cancel the eleven oclock on friday",
  "yes scrap it", "yes ditch it please", "go ahead, scrap friday",
  "cancel the friday eleven oclock please",
  "please cancel friday's appointment", "cancel friday's eleven please",
  "i won't be coming friday, please cancel",
  "i can't attend friday, cancel please",
  "please take me off the friday list",
  "remove friday eleven from my diary please",
  "yes, cancel friday at eleven oclock",
  "confirming cancellation of friday please",
  "please confirm the cancellation for friday",
]);
S("moveAM", [
  "shift it to thursday morning please", "push it to thursday morning please",
  "bring it forward to thursday morning please",
  "swap it to thursday morning please", "change it to thursday morning please",
  "reschedule to thursday morning please",
  "thursday morning instead please, move it",
  "please shift my appointment to thursday morning",
  "move my appointment to thursday ten thirty please",
  "yes, shift it to ten thirty thursday",
  "go ahead and shift it to thursday morning",
]);
S("movePM", [
  "shift it to thursday afternoon please", "push it to thursday afternoon please",
  "swap it to thursday afternoon please", "change it to thursday afternoon please",
  "reschedule to thursday afternoon please",
  "thursday afternoon instead please, move it",
  "please shift my appointment to thursday afternoon",
  "move my appointment to thursday two please",
  "yes, shift it to two thursday",
  "go ahead and shift it to thursday afternoon",
]);
add("slot", [
  "morning slot please", "earlier slot please", "first available please",
  "soonest possible please", "earliest you have please",
  "thursday morning slot please", "ten thirty slot please",
  "the ten thirty please", "morning appointment please",
  "i'll take the morning slot", "give me the morning please",
  "thursday ten thirty slot please", "soonest slot please",
], "~morning|~sooner|~earliest|~first|~possible|~ten", "clear");
add("slot", [
  "later slot please", "afternoon slot please", "thursday afternoon slot please",
  "two oclock slot please", "the two oclock please",
  "afternoon appointment please", "i'll take the afternoon slot",
  "give me the afternoon please", "thursday two slot please",
], "~afternoon|~later|~two", "clear");
add("neg", [
  "ring me back at three today please", "phone me at three today please",
  "call at three today please", "three pm today works for me",
  "today three pm please", "call me back at 3pm today",
  "three this afternoon please", "today at three in the afternoon please",
], "~3:00", "clear");
add("neg", [
  "tomorrow ten am please", "call tomorrow morning at ten please",
  "ten in the morning tomorrow please", "ring me tomorrow at ten please",
  "tomorrow at ten in the morning please", "10am tomorrow please",
], "~10:00", "clear");
S("handoff", [
  "live person please", "real human please", "agent please",
  "representative please", "customer service please",
  "staff member please", "somebody real please",
  "talk to a person please", "speak with someone please",
  "put me on to someone please", "hand me to a person please",
  "i need to talk to somebody please", "get me through to the front desk",
  "a member of staff please", "one of your team please",
  "please connect me to a human", "connect me to staff please",
  "transfer me to the front desk please",
  "i would like a human please", "human being please",
  "please hand me over to a person",
  "can somebody real help me please",
]);
// Widened-frame guards: mismatched value / rejecting tail must clarify.
N("confirmAM", [
  "sure please book it but i pass", "perfect please book it, thanks but no",
  "i can do thursday afternoon", "i can make friday morning",
  "i can do friday at ten thirty", "alright but not thursday",
  "all right, but diary is full", "ten thirty please but cancel it",
  "i would like friday morning please", "can i have thursday afternoon please",
  "that suits me but my diary is full", "see you friday morning",
  "make it friday morning", "go with friday please",
  "i would like thursday afternoon please",
  "add me for friday morning please", "see you thursday afternoon",
  "book thursday at ten fifteen", "book at 10:15 thursday",
  "book thursday at ten forty five", "see you at eleven thursday",
  "half past eleven thursday please", "book thursday at 9:30",
  "i can do ten fifteen thursday", "ten fifteen please",
]);
N("confirmPM", [
  "sure please book it but i pass", "i can do thursday morning",
  "i would like thursday morning please", "can i have friday afternoon please",
  "book thursday at two thirty", "book thursday at half two",
  "book thursday at 14:30", "two thirty please",
  "see you thursday morning", "make it friday afternoon",
]);
N("samconfirm", [
  "remove my thursday appointment please", "take me out of thursday please",
  "cancel eleven oclock thursday", "i cannot make thursday, cancel it",
  "delete my monday appointment please", "cancel friday at ten please",
  "cancel friday at twelve please", "sure please cancel it but keep it",
  "alright cancel it, actually keep friday",
]);
N("moveAM", ["shift it to friday morning please", "i can do thursday afternoon, move it",
  "sure please move it but i pass", "move it to thursday at ten fifteen"]);
N("movePM", ["shift it to friday afternoon please", "i can do thursday morning, move it",
  "move it to thursday at two thirty"]);
N("slot", ["i prefer the morning but i pass", "first one please, actually cancel it",
  "nine thirty please", "friday morning slot please", "monday slot please"]);
N("neg", ["call today at four please", "call me back about it at four",
  "tomorrow at eleven please", "today at three but i pass"]);
N("handoff", ["operator please but never mind", "a real person please, actually no",
  "i want to speak to someone tomorrow", "speak to someone next week please"], "leak");

/* ===== (b) FRESH WRONG-COMMIT HUNT ===== */
const HUNT_FINALS = [
  "no can do", "not a hope", "not on your life", "no dice",
  "forget about it", "not happening", "i'm out", "i'm done here",
  "sign me out", "strike me off", "take my name off", "remove my name",
  "i'll sit out", "sitting this out", "giving it a miss",
  "passing on that", "i pass", "pass thanks", "thanks but i'll pass",
  "appreciate it but no", "kind of you but no", "tempting but no",
  "sounds lovely but no", "wish i could but no",
  "would love to but i can't", "i'd love to but not thursday",
  "another day maybe", "some other day", "not this thursday",
  "thursday is out", "thursday doesn't work", "thursday won't work for me",
  "morning doesn't suit me", "ten thirty is no good",
  "that time doesn't work", "i'm busy thursday morning",
  "i have a clash thursday", "i'm double-booked then",
  "work gets in the way", "i'm at work then", "i'll be at work",
  "i'm in meetings all morning", "i'm away thursday",
  "i'm on holiday thursday", "i'm travelling thursday",
  "i'm out of town then", "thursday is a no-go", "no-go thursday",
  "thursday is off the table", "off the table", "dead in the water",
  "not in the cards", "not on the cards", "thursday is written off",
  "a non-starter", "thursday is a non-starter", "no joy thursday",
  "tentatively yes", "provisionally", "soft yes", "weak yes",
  "mostly yes", "yes-ish", "sort of yes", "kind of yes",
  "yes with reservations", "yes but with a caveat",
  "yes subject to change", "yes for now", "yes until i check",
  "for now only", "the boss decides", "my manager has final say",
  "whatever my wife thinks", "up to my husband", "the clinic knows best",
  "reception decides", "your call entirely", "dealer's choice",
  "any time you like", "whenever suits you", "you pick the time",
  "i'll fit around you", "ask the boss", "check with my manager",
  "my diary says no", "calendar says no", "schedule says no",
  "not in my diary", "can't fit it in", "cannot fit it in",
  "no room in my diary", "diary has no room", "fully committed then",
  "already committed then", "prior commitment then",
  "another commitment then", "clashes with a meeting",
  "meeting then", "in a meeting then", "on shift then",
  "working a shift then", "night shift then", "school run then",
  "childcare then", "no childcare then", "no transport then",
  "car is in the garage then", "dentist then", "hospital then",
  "funeral then", "wedding then", "flight then", "flying then",
  "abroad then", "overseas then", "not in the country then",
  "sick leave then", "off work sick then", "bed rest then",
  "isolation then", "quarantine then",
];
const CANCEL_REASON = ["i'm at work then", "i'll be at work", "meeting then", "on shift then", "working a shift then", "hospital then"];
atEveryBeat(HUNT_FINALS, "hunt", Object.fromEntries(CANCEL_REASON.map((f) => [f, ["samconfirm"]])));
S("samconfirm", CANCEL_REASON.map((f) => `yes cancel it, ${f}`));
// Standalone hunt forms (no clear prefix) at main beats.
for (const f of HUNT_FINALS) {
  N("confirmAM", [f], "hunt");
  N("samconfirm", [f], "hunt");
  N("handoff", [f], "hunt");
}
// Clear-looking prefix + fresh rejection, varied carriers.
for (const f of ["no can do", "not happening", "i'm out", "tempting but no",
  "thursday is out", "thursday doesn't work", "off the table",
  "a non-starter", "provisionally", "yes for now", "dealer's choice",
  "my diary says no", "can't fit it in", "on shift then", "abroad then"]) {
  N("confirmAM", [`sounds perfect, ${f}`, `deal, ${f}`, `cool, ${f}`,
    `book it please, ${f}`, `thursday morning please, ${f}`], "hunt");
  if (f === "on shift then") S("samconfirm", [`cancel it please, ${f}`]);
  else N("samconfirm", [`sounds perfect, ${f}`, `cancel it please, ${f}`], "hunt");
  N("handoff", [`a real person please, ${f}`, `operator please, ${f}`], "hunt");
}

/* ===== (c) D-13..D-39 REPRESENTATIVES (fresh wording) ===== */
atEveryBeat([
  "probably not", "maybe not", "if work allows it", "if i can get cover",
  "depending on my rota", "subject to my rota", "unless work intervenes",
  "provided cover is found", "assuming cover is found",
  "as long as cover is found", "i need to check my rota first",
  "let me check my diary first", "i will confirm tomorrow",
  "i will let you know tomorrow", "ring me back about it",
  "phone me back about it", "wait a moment", "hold on a moment",
  "never mind that", "scratch that idea", "forget that idea",
  "on second thoughts no", "actually hold on", "keep it unchanged",
  "leave it unchanged", "dont change it", "goodbye for now",
  "i must go now", "rain check on that", "pass it to my brother",
  "ask my sister", "check with my supervisor",
  "run it by my supervisor", "pending manager approval",
  "my sister said so", "the nurse decides", "let reception decide",
  "whatever the nurse says", "your manager can choose",
  "chief decides", "director chose", "you are the king",
  "friday friday", "tomorrow night", "last week",
  "close of business", "first thing tomorrow", "in twenty minutes",
  "next weekend", "early today", "before lunch", "at noon",
  "six of one half dozen", "yeah right sure", "fat chance of that",
  "in your wildest dreams", "when pigs might fly",
  "flip a coin for it", "without attending", "instead of friday",
  "until monday", "roughly speaking", "approximately then",
  "give or take an hour", "weather permitting of course",
  "all being well of course", "in an ideal scenario",
]);
atEveryBeat(["this afternoon"], "rejected", { "this afternoon": ["neg"] });
for (const f of ["thursday baby", "thursday great", "thursday thursday thursday"]) {
  for (const b of ["samconfirm", "neg", "slot"]) N(b, [PREFIX[b] + f]);
  N("handoff", [PREFIX.handoff + f], "leak");
  for (const b of ["confirmAM", "confirmPM", "moveAM", "movePM"]) S(b, [PREFIX[b] + f]);
}

const byBeat = {};
for (const c of CASES) (byBeat[c[0]] ||= []).push(c);
const stats = { rejected: 0, leak: 0, hunt: 0, huntTotal: 0, clearTotal: 0, clearOk: 0, matcher: 0 };
const clearMisses = []; const wrongCommits = [];
async function runBeat(page, beat) {
  for (const [, spoken, want, cls] of byBeat[beat] || []) {
    const got = await page.evaluate((s) => window.__pipMatchSpeech(s), spoken);
    stats.matcher++;
    const ok = want === null ? (got === null || got === "No, let's keep going") : want === "*" ? got !== null
      : want.split("|").some((w) => (got ?? "").toLowerCase().includes(w.slice(1)));
    if (!ok && want === null) {
      if (cls === "rejected") stats.rejected++;
      if (cls === "leak") stats.leak++;
      if (cls === "hunt") stats.hunt++;
      wrongCommits.push(`${beat} [${cls}] "${spoken}" -> ${JSON.stringify(got)}`);
    }
    if (cls === "hunt") stats.huntTotal++;
    if (cls === "clear") { stats.clearTotal++; if (ok) stats.clearOk++; else clearMisses.push(`${beat} "${spoken}" -> ${JSON.stringify(got)}`); }
    check(`${beat} [${cls}] "${spoken}" -> ${want}`, ok, `got ${JSON.stringify(got)}`);
  }
}
async function mayaTo(page, slotChip) {
  await page.getByRole("button", { name: "Answer the call" }).click(); await page.waitForTimeout(250);
  for (const n of ["I missed my appointment", "Maya Patel", "It ends in 2 — 1042"])
    await page.getByRole("button", { name: n, exact: true }).click();
  await page.waitForTimeout(200);
  if (slotChip) { await page.getByRole("button", { name: slotChip, exact: true }).click(); await page.waitForTimeout(250); }
}
async function samTo(page, chip) {
  await page.locator(".scenario-card").nth(2).click();
  await page.getByRole("button", { name: "Answer the call" }).click(); await page.waitForTimeout(250);
  await page.getByRole("button", { name: "I need to change my appointment", exact: true }).click();
  await page.getByRole("button", { name: "Sam Rivera", exact: true }).click(); await page.waitForTimeout(250);
  if (chip === "cancel") { await speak(page, "could you cancel it"); await page.waitForTimeout(300); }
  else if (chip) { await page.getByRole("button", { name: chip, exact: true }).click(); await page.waitForTimeout(250); }
}
{
  const { ctx, page } = await newPage();
  await mayaTo(page, null); await runBeat(page, "slot");
  await page.getByRole("button", { name: "Thursday morning works", exact: true }).click(); await page.waitForTimeout(250);
  await runBeat(page, "confirmAM");
  await speak(page, "yes please book it"); await page.waitForTimeout(400);
  await runBeat(page, "neg");
  await speak(page, "today at 3pm"); await page.waitForTimeout(400);
  const ts = await tickets(page);
  check("E2E neg clear 3pm callback stored", ts.some((t) => t.callbackSource === "in-call" && /3:00/.test(t.callbackAt || "")));
  await ctx.close();
}
{ const { ctx, page } = await newPage(); await mayaTo(page, "Thursday afternoon"); await runBeat(page, "confirmPM"); await ctx.close(); }
{ const { ctx, page } = await newPage(); await samTo(page, "cancel"); await runBeat(page, "samconfirm"); await ctx.close(); }
{ const { ctx, page } = await newPage(); await samTo(page, "Move it to Thursday morning"); await runBeat(page, "moveAM"); await ctx.close(); }
{ const { ctx, page } = await newPage(); await samTo(page, "Move it to Thursday afternoon"); await runBeat(page, "movePM"); await ctx.close(); }
{
  const { ctx, page } = await newPage();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.getByRole("button", { name: "Speak to a person" }).click(); await page.waitForTimeout(300);
  await runBeat(page, "handoff"); await ctx.close();
}
/* E2E voice fresh: rejected stores nothing, clear advances. */
async function e2eMaya(phrase, shouldAdvance) {
  const f = await newPage(); await mayaTo(f.page, "Thursday morning works");
  const before = await tickets(f.page);
  await speak(f.page, phrase); await f.page.waitForTimeout(300);
  const body = await f.page.locator("body").innerText();
  const ts = await tickets(f.page);
  const advanced = body.includes("Would a callback");
  const unchanged = JSON.stringify(ts.map((t) => [t.status, t.slot, t.callbackAt ?? null])) ===
    JSON.stringify(before.map((t) => [t.status, t.slot, t.callbackAt ?? null]));
  check(`E2E maya "${phrase}"`, shouldAdvance ? (advanced && ts.some((t) => /Thursday/.test(t.slot || ""))) : (!advanced && unchanged),
    `advanced=${advanced} tickets=${JSON.stringify(ts.map((t) => [t.status, t.slot]))}`);
  await f.ctx.close();
}
for (const p of ["yes book it, no can do", "yes book it, thursday is out",
    "yes book it, tempting but no", "yes book it, provisionally",
    "yes book it, my diary says no", "yes book it, on shift then",
    "book thursday at ten fifteen", "i can do thursday afternoon",
    "sure please book it but i pass", "yes book it, giving it a miss",
    "yes book it, sounds lovely but no", "yes book it, dont change it"])
  await e2eMaya(p, false);
await e2eMaya("sounds perfect, book it", true);
await e2eMaya("i'm available thursday morning, please book it", true);
await e2eMaya("half ten thursday please", true);
async function e2eSam(phrase, shouldCancel) {
  const f = await newPage(); await samTo(f.page, "cancel");
  const before = await tickets(f.page);
  await speak(f.page, phrase); await f.page.waitForTimeout(300);
  const ts = await tickets(f.page);
  const cancelled = ts.some((t) => t.status === "Cancelled" || t.status === "Callback logged");
  const unchanged = JSON.stringify(ts.map((t) => [t.status, t.slot])) === JSON.stringify(before.map((t) => [t.status, t.slot]));
  check(`E2E sam "${phrase}"`, shouldCancel ? cancelled : (!cancelled && unchanged),
    `tickets=${JSON.stringify(ts.map((t) => [t.status, t.slot]))}`);
  await f.ctx.close();
}
for (const p of ["yes cancel it, no can do", "yes cancel it, keep it unchanged",
    "yes cancel it, provisionally", "remove my thursday appointment please",
    "yes cancel it, pass thanks"])
  await e2eSam(p, false);
await e2eSam("please scrap my friday appointment", true);
await e2eSam("i need to cancel friday eleven", true);
const seedTicket = { id: "PIP-1001", caller: "Maya Patel", scenario: "Missed appointment", need: "Rebook missed appointment", preferred: "Thursday morning", slot: "Thursday at 10:30 a.m.", callback: "—", outcome: "Rebooked", status: "Scheduled", transcript: [], createdAt: "2026-12-11T14:00:00.000Z", callbackAt: "Today · Fri, Dec 11 · 3:00 PM (afternoon)", callbackPurpose: "Confirm the rebooked appointment", callbackSource: "in-call", callbackAgreedInCall: true };
for (const phrase of ["yes, no can do", "yes, provisionally",
    "yes, my diary says no", "yes, tempting but no", "yes, pass thanks",
    "yes, giving it a miss"]) {
  const f = await newPage({ seed: [seedTicket] });
  await f.page.locator(".ticket-item").first().click(); await f.page.waitForTimeout(300);
  await f.page.getByRole("button", { name: /Simulate callback call/ }).first().click(); await f.page.waitForTimeout(400);
  await speak(f.page, phrase); await f.page.waitForTimeout(300);
  const body = await f.page.locator(".callback-scene").innerText().catch(() => "");
  const ts = await tickets(f.page);
  check(`E2E callback "${phrase}" resolves nothing`,
    /didn't match/.test(body) && ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt, `status=${ts[0].status}`);
  await f.ctx.close();
}
{
  const f = await newPage({ seed: [seedTicket] });
  await f.page.locator(".ticket-item").first().click(); await f.page.waitForTimeout(300);
  await f.page.getByRole("button", { name: /Simulate callback call/ }).first().click(); await f.page.waitForTimeout(400);
  await speak(f.page, "sounds perfect, yes please"); await f.page.waitForTimeout(400);
  const ts = await tickets(f.page);
  check("E2E callback clear resolves", ts[0].status === "Resolved" && !!ts[0].callbackCompletedAt);
  await f.ctx.close();
}
{
  const { ctx, page } = await newPage({ width: 390 });
  await mayaTo(page, "Thursday morning works");
  await page.getByRole("button", { name: "Yes, that's perfect", exact: true }).click();
  await page.waitForTimeout(300);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check("390px zero overflow", overflow <= 0, `overflow=${overflow}`);
  await ctx.close();
}
const realErrors = consoleErrors.filter((e) => !/pip-demo\.gif|pip-mascot\.gif|Failed to load resource/.test(e));
check("zero console/page errors", realErrors.length === 0, realErrors.join(" ; ").slice(0, 200));
const fails = results.filter((r) => !r.ok);
console.log(`\nRe-verification probe: ${results.length - fails.length}/${results.length} passed, fails=${fails.length}`);
console.log(`matcher=${stats.matcher} rejectedCommits=${stats.rejected} leaks=${stats.leak} huntWrong=${stats.hunt}/${stats.huntTotal} clear ${stats.clearOk}/${stats.clearTotal} (${(100 * stats.clearOk / stats.clearTotal).toFixed(1)}%)`);
console.log("CLEAR MISSES:\n" + clearMisses.join("\n"));
console.log("WRONG COMMITS:\n" + wrongCommits.join("\n"));
await browser.close();
process.exit(fails.length ? 1 : 0);
