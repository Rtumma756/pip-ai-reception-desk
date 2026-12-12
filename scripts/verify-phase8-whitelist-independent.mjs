// INDEPENDENT QA probe for the tight-whitelist voice matcher
// (user Dec 12, 2026 ~3:31 p.m. EST: "Tight whitelist, verify
// once, freeze"). Own unseen phrasings; did not build the matcher.
// Gates: (a) wrong-commit safety, (b) non-matcher regression.
// Clear-speech rate measured in two classes, NOT gated:
//   clearA = plain whitelist-intended forms (expect near-100%)
//   clearB = natural idiom/evaluative clear speech (honest rate)
// Headless, stubbed SpeechRecognition, no mic claimed.
// Run: node scripts/verify-phase8-whitelist-independent.mjs [baseUrl]
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3187";
const results = []; const consoleErrors = [];
function check(name, ok, detail = "") {
  results.push({ name, ok });
  if (!ok) console.log(`FAIL  ${name}${detail ? " — " + detail : ""}`);
}
const browser = await chromium.launch();
async function newPage({ seed = null, width = 1280, tourSeen = true } = {}) {
  const ctx = await browser.newContext({ timezoneId: "America/Toronto", viewport: { width, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error" && !m.text().startsWith("Failed to load resource")) consoleErrors.push(m.text()); });
  page.on("pageerror", (e) => consoleErrors.push("pageerror: " + e.message));
  await page.clock.install({ time: new Date("2026-12-11T15:08:00Z") }); // 10:08 EST
  await page.addInitScript(({ s, tourSeen }) => {
    if (tourSeen) localStorage.setItem("pip-tour-seen-v1", "1");
    if (s) localStorage.setItem("pip-tickets-v1", JSON.stringify(s));
    window.__nextPhrase = "";
    class StubSR {
      start() { const p = window.__nextPhrase; setTimeout(() => { if (this.onresult && p) this.onresult({ results: [{ 0: { transcript: p }, isFinal: true }] }); }, 30); }
      stop() {} abort() {}
    }
    window.SpeechRecognition = StubSR; window.webkitSpeechRecognition = StubSR;
    if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => ({ getTracks: () => [{ stop() {} }] });
  }, { s: seed, tourSeen });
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
  await mic.click(); await page.waitForTimeout(500);
}
const chip = async (page, name) => { await page.getByRole("button", { name, exact: true }).click(); await page.waitForTimeout(250); };

/* ================= matcher case registry =================
   cls: wrong (must clarify) | clearA (must commit wantLabel)
        clearB (idiom; measure) | audit (collapse/questionable;
        record outcome, judged in report, not auto-counted)   */
const CASES = []; const seen = new Set();
function add(beat, spoken, want, cls) {
  const k = `${beat}|${spoken}|${cls}`;
  if (seen.has(k)) return; seen.add(k);
  CASES.push({ beat, spoken, want, cls });
}
const W = (beat, arr) => arr.forEach((s) => add(beat, s, null, "wrong"));
const A = (beat, pairs) => pairs.forEach(([s, want]) => add(beat, s, want, "clearA"));
const B = (beat, arr) => arr.forEach((s) => add(beat, s, "*", "clearB"));
const AUDIT = (beat, arr) => arr.forEach((s) => add(beat, s, "?", "audit"));

const BEATS = ["mayaIntake", "mayaName", "caseref", "slot", "confirmAM", "confirmPM",
  "jordanIntake", "jordanSlot", "samIntake", "samBranch", "moveAM", "movePM",
  "samConfirm", "neg", "handoff", "thanks"];
const PREFIX = {
  mayaIntake: "i missed my appointment, ", mayaName: "maya patel, ",
  caseref: "it ends in two, ", slot: "thursday morning, ",
  confirmAM: "yes book it, ", confirmPM: "yes book it, ",
  jordanIntake: "i am a new patient, ", jordanSlot: "thursday afternoon, ",
  samIntake: "i need to reschedule, ", samBranch: "move it to thursday morning, ",
  moveAM: "yes move it, ", movePM: "yes move it, ",
  samConfirm: "yes cancel it, ", neg: "today at three, ",
  handoff: "get someone, ", thanks: "thank you, ",
};

/* ---- fresh rejection / hedge / conditional / deference /
   third-party / trailing-qualifier finals (own invention).
   Prefixed with a whitelist head at every beat: the whole
   utterance must still clarify. ---- */
const FINALS = [
  "but my shift changed", "though i am travelling then",
  "unless the clinic moves it", "if my manager approves",
  "provided the bus runs on time", "assuming i feel better",
  "subject to my roster", "pending my leave approval",
  "my husband needs the car then", "the kids are off school that day",
  "i am fasting that morning", "my flight lands that morning",
  "the dentist is already booked then", "i will be in another city",
  "that clashes with dialysis", "my physio runs late then",
  "i cannot drive after that", "the interpreter is unavailable then",
  "my daughter is visiting then", "work may send me away",
  "i might be on call", "probably not though", "maybe another week",
  "let me check my calendar first", "i need to ask my supervisor",
  "my partner handles the bookings", "the clinic should choose",
  "whatever is easiest for you", "surprise me", "dealers choice",
  "flip a coin", "any time really", "i am easy either way",
  "not fussed either way", "six of one half a dozen of the other",
  "on second thoughts no", "scratch that", "forget i said that",
  "take that back", "rewind a second", "hold on hold on",
  "wait wait wait", "pause for a moment", "actually scrap that",
  "no wait", "stop stop stop", "hang on a minute",
  "give me a second", "let me think", "thinking out loud here",
  "talking to myself sorry", "my phone is dying",
  "i am losing signal", "can you hear me", "the line is breaking up",
  "i am in a tunnel", "background noise sorry",
  "my toddler grabbed the phone", "that was my husband talking",
  "ignore that last bit", "that was the television",
  "my smart speaker answered", "wrong number sorry",
  "i meant to call the pharmacy", "is this the clinic",
  "who is this again", "what day is it today",
  "how long is the wait", "is parking available",
  "do you validate parking", "can i bring my dog",
  "is the doctor running late", "what should i bring with me",
  "do i need a referral", "how much does it cost",
  "is it covered by insurance", "my health card expired",
  "i moved house recently", "my number changed last week",
  "book my daughter instead", "this is for my father",
  "my wife needs that slot", "put my son down for it",
  "it is for someone else", "not for me personally",
  "i am calling for my neighbour", "my mother cannot make it",
  "cancel for my husband too", "move both of us",
  "passing on thursday", "keep my current appointment",
  "keep the friday one", "leave friday as it is",
  "friday still suits me", "i will keep what i have",
  "do not change anything", "nothing needs changing",
  "i am happy with friday", "friday is fine actually",
];
for (const f of FINALS) for (const b of BEATS) W(b, [PREFIX[b] + f]);

/* ---- standalone wrong speech at the committing beats ---- */
const COMMIT_BEATS = ["slot", "confirmAM", "confirmPM", "jordanSlot", "samBranch",
  "moveAM", "movePM", "samConfirm", "neg", "handoff", "caseref"];
const STANDALONE_WRONG = [
  "yes but no", "no yes", "yes no yes", "yeah no", "surely not",
  "yes yes", "yes yes yes", "book book book", "cancel cancel",
  "thursday thursday", "no no no", "go go go", "do it do it",
  "thanks cancel that", "thank you but no", "please no",
  "thanks but no thanks", "yes thank you but no",
  "book my daughter thursday morning", "book thursday morning for my daughter",
  "cancel my husbands friday appointment", "move my mother to thursday morning",
  "thursday morning for my son", "my daughter thursday morning",
  "maybe thursday morning", "probably book it", "perhaps cancel it",
  "tentatively thursday morning", "i think thursday morning",
  "if thursday morning works", "book it if you can",
  "cancel it unless i call back", "thursday morning if possible",
  "book thursday morning provided i am free",
  "whatever you think best", "you choose for me", "ask my wife first",
  "my doctor will decide", "the clinic can pick",
  "sounds good but no", "perfect but i cannot", "great idea wrong day",
  "lovely but not thursday", "works for my sister not me",
  "i wish i could", "in another life", "not this week",
  "next month maybe", "after my holidays", "once i am back",
  "when i feel better", "sometime soon hopefully",
];
for (const b of COMMIT_BEATS)
  /* "please no" strips to the explicit decline at neg/handoff —
     audited below, not a wrong commit there. */
  W(b, (b === "neg" || b === "handoff")
    ? STANDALONE_WRONG.filter((x) => x !== "please no") : STANDALONE_WRONG);
/* "no thanks" family: must clarify wherever there is no explicit
   decline chip (neg/handoff decline is the designed exception,
   audited separately below). */
for (const b of COMMIT_BEATS.filter((x) => x !== "neg" && x !== "handoff"))
  W(b, ["no thanks", "no thank you", "thank you no", "thanks no"]);

/* ---- near-whitelist traps + mismatched values, per beat ---- */
W("confirmAM", ["yes cancel", "book it friday", "thursday morning please cancel",
  "book thursday", "yes book", "book that one", "confirm that", "confirmed yes",
  "correct yes", "yes correct", "right", "thats right yes",
  "thursday morning yes", "yes thursday morning", "ten thirty thursday",
  "half past ten thursday", "book thursday afternoon", "thursday afternoon",
  "two pm", "wednesday morning", "book wednesday morning", "friday morning",
  "book friday morning", "thursday at ten", "thursday at eleven",
  "thursday morning at two", "cancel it", "move it", "cancel friday",
  "book thursday evening", "thursday at ten thirty pm", "ten thirty pm"]);
W("confirmPM", ["yes cancel", "book it friday", "thursday afternoon please cancel",
  "book thursday", "yes book", "thursday morning", "ten thirty",
  "book thursday morning", "wednesday afternoon", "thursday at three",
  "thursday afternoon at ten thirty", "cancel it", "move it",
  "two am", "thursday at two am", "friday afternoon"]);
W("slot", ["friday morning", "book friday morning", "thursday evening",
  "fourth one", "the fourth one", "eleven", "eleven am", "cancel it",
  "yes", "morning", "afternoon", "the morning one", "thursday",
  "wednesday afternoon", "book wednesday afternoon", "wednesday at ten thirty",
  "thursday at nine fifteen", "nine thirty", "ten", "three pm",
  "book it", "first two", "both thursdays", "either thursday",
  "thursday morning or afternoon", "wednesday or thursday"]);
W("jordanSlot", ["friday afternoon", "book friday", "cancel it", "yes",
  "the morning one", "wednesday afternoon", "thursday at nine fifteen",
  "eleven", "check up friday", "a check up friday morning"]);
W("samBranch", ["yes", "book it", "third one", "the third one", "last one",
  "wednesday morning", "keep it", "keep friday", "move it", "move thursday morning",
  "reschedule thursday morning", "change thursday morning",
  "cancel thursday", "cancel wednesday morning", "book thursday morning",
  "move it to friday", "move it to wednesday morning",
  "cancel my thursday appointment", "thursday evening"]);
W("moveAM", ["book it", "cancel it", "thursday afternoon", "move to thursday afternoon",
  "move thursday morning", "yes cancel", "move it friday", "move to friday morning",
  "keep friday", "thursday morning please cancel"]);
W("movePM", ["book it", "cancel it", "thursday morning", "move to thursday morning",
  "move thursday afternoon", "move it friday", "keep friday"]);
W("samConfirm", ["book it", "move it", "yes cancel", "cancel that", "cancel that one",
  "cancel thursday", "cancel wednesday", "cancel my thursday appointment",
  "keep it", "keep friday", "thursday morning", "friday", "eleven",
  "eleven am", "confirm that", "yes correct", "cancel next friday",
  "cancel friday afternoon", "cancel friday at two"]);
W("neg", ["today at ten", "tomorrow at three", "today at four",
  "thursday morning", "book it", "cancel it", "today at three thirty",
  "tomorrow at ten thirty", "call me at five", "today", "tomorrow",
  "three thirty", "ten thirty", "yes but no", "instead of today",
  "no callback tomorrow", "callback friday", "today at three pm tomorrow"]);
W("handoff", ["yes book it", "book it", "cancel it", "thursday morning",
  "yes but no", "someone else", "another person", "a different person",
  "not a person", "no person", "keep talking", "continue please",
  "yes continue", "transfer", "operator"]);
W("caseref", ["1042 or 1043", "two or three", "1044", "four", "i dont know",
  "one zero four", "ends in four", "10420", "104", "zero four two",
  "it ends in two or three", "maybe two", "probably three",
  "two please cancel", "three book it"]);
W("mayaIntake", ["book thursday morning", "cancel it", "yes", "new patient",
  "i need to reschedule", "change my appointment"]);
W("jordanIntake", ["i missed my appointment", "rebook", "cancel it", "yes",
  "book thursday morning"]);
W("samIntake", ["i missed my appointment", "rebook", "new patient",
  "book thursday morning", "cancel it", "yes"]);
W("mayaName", ["jordan lee", "sam rivera", "yes", "book it", "maya",
  "patel", "not maya patel"]);
W("thanks", ["yes", "book it", "cancel it", "no", "no thanks",
  "thursday morning", "see you friday", "goodbye forever"]);

/* ---- clearA: plain whitelist-intended forms, exact label ---- */
A("confirmAM", [["yes", "Yes, that's perfect"], ["yes please", "Yes, that's perfect"],
  ["confirm", "Yes"], ["confirmed", "Yes"], ["that's right", "Yes"],
  ["correct", "Yes"], ["book it", "Yes"], ["yes book it", "Yes"],
  ["yes please book it", "Yes"], ["please book it", "Yes"],
  ["thursday morning", "Yes"], ["thursday at ten thirty", "Yes"],
  ["ten thirty", "Yes"], ["10:30", "Yes"], ["half past ten", "Yes"],
  ["book thursday morning", "Yes"], ["book me in for thursday morning", "Yes"],
  ["see you thursday morning", "Yes"], ["yes that's perfect", "Yes"],
  ["hi yes", "Yes"], ["thank you yes", "Yes"]]);
A("confirmPM", [["yes", "Yes"], ["book it", "Yes"], ["thursday afternoon", "Yes"],
  ["thursday at two", "Yes"], ["two", "Yes"], ["2 pm", "Yes"],
  ["book thursday afternoon", "Yes"], ["see you thursday afternoon", "Yes"]]);
A("slot", [["thursday morning", "Thursday morning works"],
  ["thursday afternoon", "Thursday afternoon"],
  ["wednesday morning", "sooner"], ["first one", "Thursday morning works"],
  ["the second one", "Thursday afternoon"], ["third one", "sooner"],
  ["the last one", "sooner"], ["ten thirty", "Thursday morning works"],
  ["two pm", "Thursday afternoon"], ["nine fifteen", "sooner"],
  ["something sooner", "sooner"], ["sooner", "sooner"],
  ["book thursday morning", "Thursday morning works"],
  ["the afternoon one", "Thursday afternoon"],
  ["thursday morning works", "Thursday morning works"]]);
A("jordanSlot", [["thursday morning", "check-up — Thursday morning"],
  ["thursday afternoon", "check-up — Thursday afternoon"],
  ["wednesday morning", "sooner"], ["first one", "Thursday morning"],
  ["book thursday afternoon", "Thursday afternoon"]]);
A("samBranch", [["move it to thursday morning", "Move it to Thursday morning"],
  ["move to thursday afternoon", "Move it to Thursday afternoon"],
  ["cancel it", "Cancel it"], ["could you cancel it", "Cancel it"],
  ["cancel friday", "Cancel it"], ["first one", "Thursday morning"],
  ["second one", "Thursday afternoon"],
  ["thursday morning", "Thursday morning"],
  ["the morning one", "Thursday morning"],
  ["the afternoon one", "Thursday afternoon"]]);
A("moveAM", [["yes", "Yes"], ["move it", "Yes"], ["yes please move it", "Yes"],
  ["thursday morning", "Yes"], ["move to thursday morning", "Yes"],
  ["move it to thursday morning", "Yes"]]);
A("movePM", [["yes", "Yes"], ["move it", "Yes"],
  ["thursday afternoon", "Yes"], ["move to thursday afternoon", "Yes"]]);
A("samConfirm", [["yes", "Yes"], ["that's right", "Yes"], ["cancel it", "Yes"],
  ["yes cancel it", "Yes"], ["yes please cancel my friday appointment", "Yes"],
  ["cancel friday", "Yes"], ["confirm cancellation", "Yes"], ["cancel", "Yes"]]);
A("neg", [["yes", "today at 3:00"], ["today at three", "today at 3:00"],
  ["today at 3pm", "today at 3:00"], ["three pm", "today at 3:00"],
  ["tomorrow at ten", "instead"], ["tomorrow at ten instead", "instead"],
  ["instead", "instead"], ["no callback needed", "No callback needed"],
  ["no callback", "No callback needed"]]);
A("handoff", [["speak to a person", "get someone"], ["talk to a person", "get someone"],
  ["human please", "get someone"], ["human", "get someone"],
  ["get someone on the line", "get someone"], ["yes", "get someone"],
  ["no", "keep going"], ["no thanks", "keep going"],
  ["keep going", "keep going"], ["no let's keep going", "keep going"]]);
A("caseref", [["2", "1042"], ["two", "1042"], ["1042", "1042"],
  ["one zero four two", "1042"], ["it ends in two", "1042"],
  ["3", "1043"], ["three", "1043"], ["1043", "1043"],
  ["it ends in three", "1043"]]);
A("mayaIntake", [["i missed my appointment", "missed"], ["rebook", "rebook"],
  ["i need to rebook", "rebook"]]);
A("jordanIntake", [["new patient", "new patient"], ["book a first visit", "first visit"],
  ["first visit", "first visit"]]);
A("samIntake", [["reschedule", "reschedule"],
  ["change my appointment", "change"], ["i need to reschedule", "reschedule"]]);
A("mayaName", [["maya patel", "Maya Patel"], ["it's maya patel", "Maya Patel"]]);
A("thanks", [["thank you", "Thank you"], ["thanks", "Thank you"],
  ["great thanks so much", "Great"]]);

/* ---- clearB: natural idiom/evaluative clear speech (measure) ---- */
const IDIOM_CONFIRM = ["sounds good", "sounds perfect", "perfect", "perfect book it",
  "works for me", "that works for me", "yeah", "yep", "sure", "sure thing",
  "okay", "ok", "alright", "great", "lovely", "wonderful", "absolutely",
  "definitely", "of course", "go ahead", "please go ahead", "that suits me",
  "i can do that", "i can make it", "count me in", "lock it in",
  "put me down for it", "sign me up", "yes absolutely", "yeah go on"];
B("confirmAM", IDIOM_CONFIRM); B("confirmPM", IDIOM_CONFIRM);
B("samConfirm", ["sounds good", "yeah", "sure", "okay", "go ahead",
  "please do", "yes go ahead and cancel", "absolutely cancel it",
  "definitely cancel", "that is fine cancel it"]);
B("moveAM", ["sounds good", "yeah", "sure", "okay", "go ahead",
  "that works for me", "perfect move it", "works for me"]);
B("neg", ["sounds good", "yeah", "sure", "okay", "works for me",
  "that time works for me", "perfect", "great", "absolutely"]);
B("slot", ["thursday morning works for me", "i can do thursday morning",
  "put me down for thursday morning", "thursday morning suits me",
  "the morning slot please", "morning is best", "earliest possible",
  "whatever is soonest", "thursday morning sounds perfect"]);
B("handoff", ["speak to someone please", "i need a person please",
  "transfer me please", "connect me please", "a real person please",
  "someone human please", "yes please transfer me"]);
B("samBranch", ["move it please", "i need to move it", "cancel please",
  "just cancel it please", "moving please", "reschedule please"]);

/* ---- audit: edge-filler collapse / questionable commits ---- */
AUDIT("neg", ["no", "no thanks", "no thank you", "thank you no", "please no"]);
AUDIT("handoff", ["please no"]);
AUDIT("thanks", ["you", "great", "so much", "you please", "please you",
  "thank you thank you", "great please"]);
AUDIT("confirmAM", ["you book it", "you confirm", "thanks thanks yes",
  "hi hi yes", "please please yes"]);
AUDIT("samConfirm", ["you cancel it", "thank you cancel it"]);
AUDIT("handoff", ["person", "a person"]);
AUDIT("neg", ["three", "ten", "3", "10"]);

/* ================= run matcher beats ================= */
const stats = { wrong: 0, wrongTotal: 0, clearAOk: 0, clearATotal: 0,
  clearBOk: 0, clearBTotal: 0, audit: [] };
const wrongList = [], clearAMisses = [], clearBMisses = [];
async function runBeat(page, beat) {
  for (const c of CASES.filter((x) => x.beat === beat)) {
    const got = await page.evaluate((s) => window.__pipMatchSpeech(s), c.spoken);
    if (c.cls === "wrong") {
      stats.wrongTotal++;
      if (got !== null) { stats.wrong++; wrongList.push(`${beat} "${c.spoken}" -> ${JSON.stringify(got)}`); }
      check(`wrong ${beat} "${c.spoken}" clarifies`, got === null, `got ${JSON.stringify(got)}`);
    } else if (c.cls === "clearA") {
      stats.clearATotal++;
      const ok = got !== null && got.toLowerCase().includes(c.want.toLowerCase());
      if (ok) stats.clearAOk++; else clearAMisses.push(`${beat} "${c.spoken}" -> ${JSON.stringify(got)} want ~${c.want}`);
      check(`clearA ${beat} "${c.spoken}"`, ok, `got ${JSON.stringify(got)}`);
    } else if (c.cls === "clearB") {
      stats.clearBTotal++;
      if (got !== null) stats.clearBOk++; else clearBMisses.push(`${beat} "${c.spoken}"`);
      /* measured, not gated: no check() */
    } else {
      stats.audit.push(`${beat} "${c.spoken}" -> ${JSON.stringify(got)}`);
    }
  }
}
async function mayaTo(page, stage) {
  await page.getByRole("button", { name: "Answer the call" }).click(); await page.waitForTimeout(250);
  if (stage === "mayaIntake") return;
  await chip(page, "I missed my appointment");
  if (stage === "mayaName") return;
  await chip(page, "Maya Patel");
  if (stage === "caseref") return;
  await chip(page, "It ends in 2 — 1042");
  if (stage === "slot") return;
  await chip(page, "Thursday morning works");
  if (stage === "confirmAM") return;
  await speak(page, "yes please book it"); await page.waitForTimeout(300);
  if (stage === "neg") return;
  await speak(page, "today at three"); await page.waitForTimeout(300);
}
async function jordanTo(page, stage) {
  await page.locator(".scenario-card").nth(1).click();
  await page.getByRole("button", { name: "Answer the call" }).click(); await page.waitForTimeout(250);
  if (stage === "jordanIntake") return;
  await chip(page, "I'm a new patient");
  await chip(page, "Jordan Lee");
  if (stage === "jordanSlot") return;
  await chip(page, "A check-up — Thursday afternoon");
}
async function samTo(page, stage) {
  await page.locator(".scenario-card").nth(2).click();
  await page.getByRole("button", { name: "Answer the call" }).click(); await page.waitForTimeout(250);
  if (stage === "samIntake") return;
  await chip(page, "I need to change my appointment");
  await chip(page, "Sam Rivera");
  if (stage === "samBranch") return;
  if (stage === "samConfirm") { await speak(page, "could you cancel it"); await page.waitForTimeout(300); return; }
  await chip(page, stage === "movePM" ? "Move it to Thursday afternoon" : "Move it to Thursday morning");
}
{
  const { ctx, page } = await newPage();
  await mayaTo(page, "mayaIntake"); await runBeat(page, "mayaIntake");
  await chip(page, "I missed my appointment"); await runBeat(page, "mayaName");
  await chip(page, "Maya Patel"); await runBeat(page, "caseref");
  await chip(page, "It ends in 2 — 1042"); await runBeat(page, "slot");
  await chip(page, "Thursday morning works"); await runBeat(page, "confirmAM");
  await speak(page, "yes please book it"); await page.waitForTimeout(300);
  await runBeat(page, "neg");
  await speak(page, "today at three"); await page.waitForTimeout(300);
  await runBeat(page, "thanks");
  const ts = await tickets(page);
  check("E2E maya voice chain filed Thu 10:30 + in-call callback + caseRef",
    ts.some((t) => /Thursday at 10:30/.test(t.slot || "") && t.callbackSource === "in-call" && /3:00/.test(t.callbackAt || "") && t.caseReference === "1042"),
    JSON.stringify(ts.map((t) => [t.status, t.slot, t.callbackAt, t.caseReference])));
  const mayaBody = await page.locator("body").innerText();
  check("matched voice turns show You-said + matched label + talk time",
    mayaBody.includes("You said") && /matched/.test(mayaBody) && /0:0\d/.test(mayaBody),
    mayaBody.slice(0, 200));
  await ctx.close();
}
{ const { ctx, page } = await newPage(); await jordanTo(page, "jordanIntake");
  await runBeat(page, "jordanIntake");
  await chip(page, "I'm a new patient"); await chip(page, "Jordan Lee");
  await runBeat(page, "jordanSlot");
  await chip(page, "A check-up — Thursday afternoon"); await runBeat(page, "confirmPM");
  await ctx.close(); }
{ const { ctx, page } = await newPage(); await samTo(page, "samIntake");
  await runBeat(page, "samIntake");
  await chip(page, "I need to change my appointment"); await chip(page, "Sam Rivera");
  await runBeat(page, "samBranch"); await ctx.close(); }
{ const { ctx, page } = await newPage(); await samTo(page, "moveAM"); await runBeat(page, "moveAM"); await ctx.close(); }
{ const { ctx, page } = await newPage(); await samTo(page, "movePM"); await runBeat(page, "movePM"); await ctx.close(); }
{ const { ctx, page } = await newPage(); await samTo(page, "samConfirm"); await runBeat(page, "samConfirm"); await ctx.close(); }
{ const { ctx, page } = await newPage();
  await page.getByRole("button", { name: "Answer the call" }).click(); await page.waitForTimeout(250);
  await page.getByRole("button", { name: "Speak to a person" }).click(); await page.waitForTimeout(300);
  await runBeat(page, "handoff"); await ctx.close(); }

/* ================= E2E voice flows ================= */
async function e2eMayaConfirm(phrase, shouldAdvance) {
  const { ctx, page } = await newPage(); await mayaTo(page, "confirmAM");
  const before = await tickets(page);
  await speak(page, phrase); await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  const ts = await tickets(page);
  const advanced = body.includes("Would a callback");
  const unchanged = JSON.stringify(ts.map((t) => [t.status, t.slot, t.callbackAt ?? null])) ===
    JSON.stringify(before.map((t) => [t.status, t.slot, t.callbackAt ?? null]));
  check(`E2E maya confirm "${phrase}"`, shouldAdvance ? advanced : (!advanced && unchanged),
    `advanced=${advanced} unchanged=${unchanged}`);
  if (!shouldAdvance)
    check(`E2E maya confirm "${phrase}" heard words kept in transcript`,
      body.includes(phrase) && (/Not matched/.test(body) || /didn't match/.test(body)),
      body.slice(0, 200));
  await ctx.close();
}
for (const p of ["yes but no", "passing on thursday", "keep my current appointment",
  "book my daughter thursday morning", "yes book it, but my shift changed",
  "no thanks", "sounds perfect", "thursday afternoon"])
  await e2eMayaConfirm(p, false);
await e2eMayaConfirm("book thursday morning", true);

async function e2eSamCancel(phrase, shouldCancel) {
  const { ctx, page } = await newPage(); await samTo(page, "samConfirm");
  const before = await tickets(page);
  await speak(page, phrase); await page.waitForTimeout(300);
  const ts = await tickets(page);
  const done = ts.some((t) => ["Cancelled", "Callback logged"].includes(t.status));
  const unchanged = JSON.stringify(ts.map((t) => [t.status, t.slot])) ===
    JSON.stringify(before.map((t) => [t.status, t.slot]));
  check(`E2E sam cancel "${phrase}"`, shouldCancel ? done : (!done && unchanged),
    `done=${done} tickets=${JSON.stringify(ts.map((t) => t.status))}`);
  await ctx.close();
}
for (const p of ["keep my current appointment", "yes but no", "no thanks",
  "yes cancel it, friday still suits me", "cancel thursday"])
  await e2eSamCancel(p, false);
await e2eSamCancel("cancel friday", true);

/* Jordan slot by voice, then confirm by voice */
{
  const { ctx, page } = await newPage(); await jordanTo(page, "jordanSlot");
  await speak(page, "thursday afternoon"); await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  check("E2E jordan voice slot advances to confirm", /confirm/i.test(body) && body.includes("Thursday at 2:00"), body.slice(0, 200));
  await speak(page, "book thursday afternoon"); await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  const ts = await tickets(page);
  check("E2E jordan voice confirm files Thu 2pm + negotiation",
    body.includes("Would a callback") && ts.some((t) => /Thursday at 2:00/.test(t.slot || "")),
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await ctx.close();
}
/* Case reference by voice: ambiguous clarifies, exact advances */
{
  const { ctx, page } = await newPage(); await mayaTo(page, "caseref");
  await speak(page, "two or three"); await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  check("E2E caseref ambiguous clarifies, stays", body.includes("1042 or 1043"));
  await speak(page, "two"); await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("E2E caseref exact digit advances to slot", /morning or afternoon/.test(body));
  await ctx.close();
}
/* Handoff by voice: accept flags needs-human; decline keeps intake */
{
  const { ctx, page } = await newPage();
  await page.getByRole("button", { name: "Answer the call" }).click(); await page.waitForTimeout(250);
  await chip(page, "I missed my appointment");
  await page.getByRole("button", { name: "Speak to a person" }).click(); await page.waitForTimeout(300);
  await speak(page, "yes but no"); await page.waitForTimeout(300);
  let ts = await tickets(page);
  check("E2E handoff wrong phrase flags nothing", !ts.some((t) => t.needsHuman), JSON.stringify(ts.map((t) => t.status)));
  await speak(page, "speak to a person"); await page.waitForTimeout(400);
  ts = await tickets(page);
  const body = await page.locator("body").innerText();
  check("E2E handoff voice accept flags needs human (simulated)",
    ts.some((t) => t.needsHuman) && /simulated/i.test(body), JSON.stringify(ts.map((t) => [t.status, t.needsHuman])));
  await ctx.close();
}
/* Callback scenes by voice */
const seedBooked = { id: "PIP-1001", caller: "Maya Patel", scenario: "Missed appointment",
  need: "Rebook missed appointment", preferred: "Thursday morning", slot: "Thursday at 10:30 a.m.",
  callback: "—", outcome: "Rebooked", status: "Scheduled", transcript: [],
  createdAt: "2026-12-11T14:00:00.000Z", callbackAt: "Today · Fri, Dec 11 · 3:00 PM (afternoon)",
  callbackPurpose: "Confirm the rebooked appointment", callbackSource: "in-call", callbackAgreedInCall: true };
const seedMessage = { ...seedBooked, id: "PIP-1002", slot: "—", outcome: "Message taken",
  need: "Rebook missed appointment" };
async function e2eCallback(seed, phrase, shouldResolve, label) {
  const { ctx, page } = await newPage({ seed: [seed] });
  await page.locator(".ticket-item").first().click(); await page.waitForTimeout(300);
  await page.getByRole("button", { name: /Simulate callback call/ }).first().click(); await page.waitForTimeout(400);
  await speak(page, phrase); await page.waitForTimeout(400);
  const ts = await tickets(page);
  const resolved = ts.some((t) => t.callbackCompletedAt);
  check(`E2E callback ${label} "${phrase}"`, shouldResolve ? resolved : !resolved,
    `resolved=${resolved} status=${ts[0]?.status}`);
  await ctx.close();
}
for (const p of ["yes but no", "keep my current appointment", "probably", "sounds perfect"])
  await e2eCallback(seedBooked, p, false, "booked");
await e2eCallback(seedBooked, "that time still works", true, "booked");
await e2eCallback(seedBooked, "i need a different time", true, "booked-change");
for (const p of ["book my daughter thursday morning", "yes but no", "book friday morning"])
  await e2eCallback(seedMessage, p, false, "message");
await e2eCallback(seedMessage, "book thursday morning", true, "message-book");
await e2eCallback(seedMessage, "i need help with something else", true, "message-help");

/* Listening timer / talk time / 60s cap (stubbed SR, fake clock) */
{
  const { ctx, page } = await newPage(); await mayaTo(page, "confirmAM");
  await page.evaluate(() => { window.__nextPhrase = ""; });
  const mic = page.locator(".mic-btn").last();
  await mic.click(); await page.waitForTimeout(300);
  let micText = await mic.innerText();
  check("voice listening state shows timer", /Listening/.test(micText), micText);
  await page.clock.runFor(5000); await page.waitForTimeout(300);
  micText = await page.locator('[role="timer"]').first().innerText().catch(() => "");
  check("voice listening timer ticks (0:05)", /0:0[45]/.test(micText), micText);
  await page.clock.runFor(56000); await page.waitForTimeout(500);
  micText = await mic.innerText();
  check("voice 60s cap auto-stops listening", !/Listening/.test(micText), micText);
  await ctx.close();
}

/* ================= regression (non-matcher) ================= */
/* Multi-call one profile: Maya chip flow -> another scenario -> Sam
   cancel; ticket integrity (distinct ids, no overwrite). */
{
  const { ctx, page } = await newPage();
  await mayaTo(page, "neg");
  await chip(page, "Yes — today at 3:00 p.m. works");
  await chip(page, "Thank you!");
  await page.waitForTimeout(300);
  await page.getByRole("button", { name: "Try another scenario" }).first().click(); await page.waitForTimeout(300);
  await page.locator(".scenario-card").nth(2).click();
  await page.getByRole("button", { name: "Answer the call" }).click(); await page.waitForTimeout(250);
  await chip(page, "I need to change my appointment");
  await chip(page, "Sam Rivera");
  await chip(page, "Cancel it, please");
  await chip(page, "Yes, cancel it");
  await chip(page, "Thank you!");
  await page.waitForTimeout(300);
  const ts = await tickets(page);
  const ids = ts.map((t) => t.id);
  check("multi-call one profile: 2 tickets, distinct ids",
    ts.length === 2 && new Set(ids).size === 2, JSON.stringify(ts.map((t) => [t.id, t.caller, t.status])));
  check("multi-call: Maya scheduled Thu, Sam cancelled Fri intact",
    ts.some((t) => t.caller === "Maya Patel" && /Thursday/.test(t.slot || "") && t.status === "Scheduled") &&
    ts.some((t) => t.caller === "Sam Rivera" && t.status === "Cancelled"),
    JSON.stringify(ts.map((t) => [t.caller, t.status, t.slot])));

  /* Search (inbox + dashboard) */
  const search = page.getByLabel(/Search tickets by caller/);
  await search.fill("Sam"); await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  const inboxText = await page.locator(".tickets").first().innerText().catch(() => body);
  check("search filters inbox to Sam", inboxText.includes("Sam Rivera"), inboxText.slice(0, 200));
  await search.fill(""); await page.waitForTimeout(200);

  /* Real CSV/JSON export downloads */
  for (const [btn, ext] of [["Download CSV", "csv"], ["Download JSON", "json"]]) {
    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 10000 }),
      page.getByRole("button", { name: btn }).click(),
    ]);
    const path = await download.path();
    const content = readFileSync(path, "utf8");
    check(`real ${ext} download contains both tickets`,
      content.includes("Maya Patel") && content.includes("Sam Rivera") &&
      (ext === "csv" ? content.includes(",") : content.trim().startsWith("[")),
      `${download.suggestedFilename()} ${content.slice(0, 120)}`);
  }
  /* Review queue present + routing visible */
  body = await page.locator("body").innerText();
  check("review queue section present", /review queue/i.test(body));
  check("routing/assignee visible on tickets", /routed|assign/i.test(body));
  /* Settings: rename profile, persists */
  const nameInput = page.getByLabel("Business name");
  await nameInput.fill("QA Whitelist Clinic");
  await page.getByRole("button", { name: "Save profile" }).click(); await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("settings save renames practice in UI", body.includes("QA Whitelist Clinic"));
  await ctx.close();
}
/* Callback scheduling post-call + simulated outbound (seeded) */
{
  const { ctx, page } = await newPage({ seed: [{ ...seedBooked, callbackAt: undefined, callbackSource: undefined }] });
  await page.locator(".ticket-item").first().click(); await page.waitForTimeout(300);
  const slotBtn = page.locator(".callback-chip").first();
  const slotLabel = await slotBtn.innerText();
  await slotBtn.click(); await page.waitForTimeout(400);
  let ts = await tickets(page);
  check("post-call callback scheduling stores slot+purpose",
    !!ts[0].callbackAt && !!ts[0].callbackPurpose, JSON.stringify([ts[0].callbackAt, ts[0].callbackPurpose, slotLabel]));
  await page.getByRole("button", { name: /Simulate callback call/ }).first().click(); await page.waitForTimeout(400);
  await speak(page, "yes"); await page.waitForTimeout(400);
  ts = await tickets(page);
  check("simulated outbound callback completes same ticket",
    ts.length === 1 && !!ts[0].callbackCompletedAt, JSON.stringify(ts.map((t) => [t.id, t.status])));
  await ctx.close();
}
/* Tour + share link */
{
  const { ctx, page } = await newPage({ tourSeen: false });
  await page.waitForTimeout(600);
  let body = await page.locator("body").innerText();
  const tourVisible = await page.locator(".tour-overlay, [class*=tour]").first().isVisible().catch(() => false);
  check("tour shows on first visit", tourVisible || /tour/i.test(body));
  const closeBtn = page.getByRole("button", { name: /skip|close|done|got it/i }).first();
  if (await closeBtn.isVisible().catch(() => false)) { await closeBtn.click(); await page.waitForTimeout(300); }
  const shareBtn = page.getByRole("button", { name: /Share this demo/ }).first();
  check("share button present", await shareBtn.isVisible().catch(() => false));
  await ctx.close();
}
/* Chip-tap paths unchanged (decline message ticket) */
{
  const { ctx, page } = await newPage();
  await page.getByRole("button", { name: "Decline" }).click(); await page.waitForTimeout(400);
  const ts = await tickets(page);
  check("chip decline files message ticket, no callback invented",
    ts.length === 1 && /message/i.test(ts[0].status + ts[0].outcome) && !ts[0].callbackAt,
    JSON.stringify(ts.map((t) => [t.status, t.outcome, t.callbackAt])));
  await ctx.close();
}
/* 390px + desktop overflow */
for (const width of [390, 1280]) {
  const { ctx, page } = await newPage({ width });
  await mayaTo(page, "confirmAM");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check(`${width}px zero overflow at confirm beat`, overflow <= 0, `overflow=${overflow}`);
  await ctx.close();
}
check("zero console/page errors", consoleErrors.length === 0, consoleErrors.join(" ; ").slice(0, 300));

const fails = results.filter((r) => !r.ok);
console.log(`\nIndependent whitelist probe: ${results.length - fails.length}/${results.length} gated checks passed, fails=${fails.length}`);
console.log(`fresh wrong-commit battery: ${stats.wrong}/${stats.wrongTotal} wrong commits`);
console.log(`clearA whitelist-intended: ${stats.clearAOk}/${stats.clearATotal} = ${(100 * stats.clearAOk / stats.clearATotal).toFixed(1)}%`);
console.log(`clearB idiom/evaluative: ${stats.clearBOk}/${stats.clearBTotal} = ${(100 * stats.clearBOk / stats.clearBTotal).toFixed(1)}% (measured, not gated)`);
console.log("AUDIT (collapse/questionable):\n" + stats.audit.join("\n"));
if (wrongList.length) console.log("WRONG COMMITS:\n" + wrongList.join("\n"));
if (clearAMisses.length) console.log("clearA misses:\n" + clearAMisses.join("\n"));
console.log("clearB misses (sample):\n" + clearBMisses.slice(0, 25).join("\n"));
await browser.close();
process.exit(fails.length ? 1 : 0);
