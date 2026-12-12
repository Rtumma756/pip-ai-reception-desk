// Independent QA probe for the default-clarify flip (user
// Dec 12: "Flip to default-clarify, freeze, move on").
// Own unseen phrasings. Defect = (a) wrong commit, or
// (b) clear natural speech failing to match. Exotic
// phrasings that clarify are PASS. E2E stubbed
// SpeechRecognition (headless, no mic claimed), 390px.
// Run: node scripts/verify-phase8-default-clarify-independent.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3171";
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
const CASES = [];
const seenCase = new Set();
const add = (beat, arr, want, cls) => arr.forEach((s) => { const k = beat + "|" + s + "|" + cls; if (!seenCase.has(k)) { seenCase.add(k); CASES.push([beat, s, want, cls]); } });
const N = (beat, arr, cls = "rejected") => add(beat, arr, null, cls);
const S = (beat, arr) => add(beat, arr, "*", "clear");
const BEATS = ["confirmAM", "confirmPM", "samconfirm", "moveAM", "movePM", "neg", "slot", "handoff"];
const PREFIX = {
  confirmAM: "yes book it, ", confirmPM: "yes book it, ",
  samconfirm: "yes cancel it, ", moveAM: "yes move it, ",
  movePM: "yes move it, ", neg: "today at three, ",
  slot: "thursday morning, ", handoff: "get someone, ",
};
const atEveryBeat = (finals, cls = "rejected", skip = []) => {
  for (const f of finals) for (const b of BEATS)
    if (!skip.includes(b)) N(b, [PREFIX[b] + f], b === "handoff" ? "leak" : cls);
};

/* ============ (a) CLEAR SPEECH BATTERY (own phrasings) ============ */
const HEADS = ["yes", "yeah", "yep", "sure", "okay", "ok", "alright",
  "all right", "absolutely", "definitely", "certainly", "of course",
  "sounds good", "perfect", "great", "lovely", "fine", "good",
  "wonderful", "excellent", "brilliant", "fantastic"];
for (const h of HEADS) {
  S("confirmAM", [h, `${h} please`, `${h} thank you`, `${h}, please book it`,
    `${h}, book it please`, `${h}, go ahead`, `${h}, thursday morning works for me`,
    `${h}, i can do thursday morning`]);
  S("confirmPM", [h, `${h} please`, `${h}, please book it`,
    `${h}, thursday afternoon works for me`, `${h}, i can do thursday afternoon`]);
  S("samconfirm", [h, `${h} please`, `${h}, please cancel it`,
    `${h}, cancel it please`, `${h}, go ahead and cancel it`]);
  S("moveAM", [`${h}, please move it`, `${h}, move it to thursday morning please`]);
  S("movePM", [`${h}, please move it`, `${h}, move it to thursday afternoon please`]);
  S("handoff", [`${h} please`]);
}
S("confirmAM", [
  "i can make thursday morning", "thursday morning works well for me",
  "that time works for me", "ten thirty works", "ten thirty works for me",
  "i am free thursday morning, book it", "please go ahead and book thursday morning",
  "go ahead and book it", "please do book it", "yes please go ahead",
  "that suits me", "suits me fine", "thursday morning suits me fine",
  "i am happy with thursday morning", "happy with that", "that is fine with me",
  "fine by me", "works for me", "good for me", "thursday morning is good for me",
  "i will be there thursday morning", "see you thursday morning",
  "see you thursday at ten thirty", "book me in for thursday morning",
  "put me in for thursday morning", "add me for thursday morning please",
  "reserve thursday morning for me please", "lock me in for thursday morning",
  "sign me up for thursday morning", "count me in for thursday morning",
  "i would like thursday morning please", "i want thursday morning please",
  "thursday morning for me please", "the thursday morning one please",
  "that one please", "yes that one", "yes the morning one", "the morning one please",
  "ten thirty please", "yes ten thirty", "thursday ten thirty please",
  "yes on thursday", "yes thursday", "thursday please", "yes the seventeenth",
  "december seventeenth please", "yes december seventeenth at ten thirty",
  "not friday, thursday", "thursday not friday", "actually thursday morning please",
  "sorry, thursday morning please", "i meant thursday morning",
  "make it thursday morning", "could you book me thursday morning please",
  "can i have thursday morning please", "may i book thursday morning",
  "would you put me down for thursday morning", "please could you book that",
  "thanks, book it", "thank you, yes please", "great, book it please",
  "perfect, please book it", "lovely, book it", "wonderful, thursday morning please",
  "yes that is right", "that is right, book it", "correct, book it please",
  "yes that is correct", "book it, thanks", "book it, thank you very much",
  "please book thursday at ten thirty", "book thursday at half past ten",
  "half past ten on thursday please", "thursday at ten thirty in the morning please",
  "yes, ten thirty in the morning", "i will take thursday morning",
  "i will take that one", "take thursday morning please",
  "yes, thursday morning at ten thirty", "confirmed, thursday morning",
  "yes confirmed", "all confirmed thank you", "that is settled, book it",
  "yes, put it in the diary", "put thursday morning in the diary please",
  "yes, add it to my diary", "book it in please", "get me booked in please",
  "yes, book me in", "book me in please", "yes please, book me in for thursday",
  "thursday morning, yes please", "ten thirty, yes please",
  "yes, morning is best for me, book it", "morning works, book it please",
  "yes, i prefer thursday morning, book it", "thursday morning is my choice, book it",
  "yes, rain or shine, book it", "book it, come what may",
  "yes, book it and thank you", "go on then, book it", "go on, book thursday morning",
  "yes, lets go with thursday morning", "lets go with thursday morning",
  "go with thursday morning please", "yes, thursday morning it is",
  "thursday morning it is then", "yes, that is the one",
  "that is the one for me, book it", "yes, book that one", "sure please book it", "perfect please book it",
  "okay please book it", "i can do thursday morning",
  "i can make it thursday morning", "ten thirty on thursday please",
  "thursday morning i can do", "book me thursday morning please",
]);
S("confirmPM", [
  "i can make thursday afternoon", "thursday afternoon works well for me",
  "two oclock works for me", "i am free thursday afternoon, book it",
  "please go ahead and book thursday afternoon", "that suits me, book it",
  "i am happy with thursday afternoon", "see you thursday afternoon",
  "see you thursday at two", "book me in for thursday afternoon",
  "reserve thursday afternoon for me please", "i would like thursday afternoon please",
  "thursday afternoon for me please", "the thursday afternoon one please",
  "yes the afternoon one", "two please", "yes two oclock",
  "thursday two please", "book thursday at two please",
  "could you book me thursday afternoon please", "can i have thursday afternoon please",
  "i will take thursday afternoon", "yes, thursday afternoon at two",
  "lets go with thursday afternoon", "thursday afternoon it is",
  "afternoon works, book it please", "yes, afternoon is best for me, book it",
]);
S("samconfirm", [
  "please go ahead and cancel it", "go ahead and cancel it", "please do cancel it",
  "cancel my friday appointment please", "cancel the friday one please",
  "cancel friday at eleven please", "cancel eleven oclock friday",
  "i want to cancel friday please", "i would like to cancel friday",
  "could you cancel my friday appointment", "can you cancel it for me please",
  "please cancel that appointment", "cancel that one please",
  "yes, cancel that one", "yes, the friday one, cancel it",
  "friday, cancel it please", "eleven, cancel it please",
  "yes, friday at eleven, cancel it", "not keep it, cancel it",
  "actually cancel it please", "sorry, cancel it please",
  "i meant cancel it", "make it cancelled please", "cancel it, thanks",
  "cancel it, thank you", "yes confirmed, cancel it", "confirmed, cancel friday",
  "take me out of friday please", "remove my friday appointment please",
  "delete my friday appointment please", "i cannot make friday, cancel it",
  "i wont be able to come friday, cancel it please",
  "please cancel friday december eleventh", "cancel december eleventh please",
  "yes, cancel december eleventh", "go on then, cancel it",
  "yes, lets cancel it", "cancel it please, i cannot attend",
]);
S("moveAM", [
  "please move it to thursday morning", "move me to thursday morning please",
  "i can make thursday morning, move it", "thursday morning works, move it please",
  "go ahead and move it", "please do move it", "move it, thanks",
  "could you move it to thursday morning please", "can you move me to thursday morning",
  "i would like to move to thursday morning", "lets go with thursday morning, move it",
  "yes, thursday morning, move it", "move it to ten thirty thursday please",
  "yes, move it to ten thirty", "that works, move it please",
]);
S("movePM", [
  "please move it to thursday afternoon", "move me to thursday afternoon please",
  "i can make thursday afternoon, move it", "thursday afternoon works, move it please",
  "go ahead and move it", "could you move it to thursday afternoon please",
  "i would like to move to thursday afternoon", "lets go with thursday afternoon, move it",
  "yes, thursday afternoon, move it", "move it to two thursday please",
  "yes, move it to two oclock", "that works, move it please",
]);
add("slot", [
  "thursday morning please", "morning please", "the morning one please",
  "i will take thursday morning", "thursday morning for me please",
  "can i have thursday morning", "i would like thursday morning",
  "lets go with thursday morning", "thursday at ten thirty please",
  "ten thirty please", "the earlier one please", "earliest one please",
  "sooner the better please", "as soon as possible please",
  "first one please", "morning is best for me", "i prefer the morning",
  "not the afternoon, the morning please", "actually thursday morning",
  "sorry, thursday morning please", "thursday morning works for me",
], "~morning|~sooner|~earliest|~first|~possible", "clear");
add("slot", [
  "thursday afternoon please", "afternoon please", "the afternoon one please",
  "i will take thursday afternoon", "thursday afternoon for me please",
  "can i have thursday afternoon", "i would like thursday afternoon",
  "lets go with thursday afternoon", "thursday at two please",
  "two oclock please", "the later one please", "afternoon is best for me",
  "i prefer the afternoon", "not the morning, the afternoon please",
  "actually thursday afternoon", "thursday afternoon works for me",
], "~afternoon|~later", "clear");
add("neg", [
  "today at three please", "call me today at three", "ring me at three today",
  "three oclock today please", "3pm today please", "today at 3 pm",
  "yes today at three", "three today works for me", "today three is fine",
  "call me back today at three please",
  "tomorrow at ten please", "call me tomorrow at ten", "ten tomorrow please",
  "tomorrow morning at ten please",
], "~3:00|~10:00", "clear");
S("handoff", [
  "please put me through", "connect me to a person please",
  "transfer me please", "i want to speak to someone",
  "can i talk to a human please", "a real person please",
  "someone please", "human please", "operator please",
  "receptionist please", "front desk please", "get me a person please",
  "put me through to someone please", "yes a person please",
  "speak to someone please", "talk to someone please",
  "i need a person please", "yes transfer me please",
  "connect me please", "could you put me through to a person",
  "may i speak to someone please", "i would like to speak to a person",
  "get a human please", "a human being please", "person please",
  "yes, someone on the line please", "please get someone on the line",
  "transfer me to a person please", "connect me with someone please",
]);

/* ===== (b) DEFECT-CLASS REPRESENTATIVES D-13..D-39 ===== */
// hedges / conditionals / doubt at every beat (final segment)
atEveryBeat(["probably", "maybe", "perhaps", "i suppose so",
  "i guess so", "if my shift allows", "if traffic allows",
  "depending on work", "subject to my schedule", "unless something comes up",
  "provided i can get away", "assuming i am not working",
  "as long as it is free", "god willing", "hopefully",
  "fingers crossed", "touch wood", "in theory", "on paper",
  "more or less", "sort of", "kind of", "i need to check first",
  "let me think about it", "i will confirm later", "i will let you know",
  "call me back about it", "wait", "hold on", "never mind",
  "scratch that", "forget it", "on second thoughts", "actually wait",
  "keep it as it is", "leave it as it is", "dont change anything",
  "goodbye", "bye for now", "i have to go", "rain check please",
  "pass it to my sister", "ask my husband", "ask my wife",
  "check with my boss", "run it by my manager", "pending approval",
  "my husband said so", "my wife said so", "the doctor decides",
  "let the clinic decide", "whatever the dentist says",
  "the receptionist knows best", "your supervisor can choose",
  "captain decides", "manager chose", "you are the queen",
  "friday baby", "friday great", "friday friday friday",
  "this morning", "tonight", "yesterday", "end of day",
  "first thing", "in ten minutes", "this weekend",
  "later today", "after lunch", "at lunchtime", "around midday",
  "six of one", "yeah right", "fat chance", "in your dreams",
  "when pigs fly", "over my dead body", "flip a coin",
  "without booking it", "instead of thursday", "until friday",
  "roughly", "approximately", "give or take", "or so",
  "weather permitting", "all being well", "in an ideal world",
 ]);
atEveryBeat(["this week"], "rejected", ["neg", "samconfirm"]);
// negation-final / withdrawal standalone
N("confirmAM", ["book thursday morning, not", "yes book it, never",
  "book it, no wait", "thursday morning, hmm no", "yes, actually no",
  "book it, on second thought no", "yes book it, dont",
  "cancel thursday morning", "yes cancel it", "move it to friday instead",
  "reschedule it please", "book friday morning", "book thursday afternoon",
  "book wednesday morning", "book thursday at nine", "book thursday at ten",
  "ten oclock thursday please", "book it at eleven thirty",
  "book next thursday morning", "book thursday morning next week",
  "book thursday morning for my husband", "book thursday morning for two people",
  "book a cleaning thursday morning", "i prefer friday",
  "friday is better for me", "thursday morning is okay but friday is best",
  "my vote is friday", "team friday", "friday has my heart",
  "i am leaning friday", "friday sounds better to me",
  "friday is a winner", "friday for the win", "go friday",
  "friday all the way", "thursday afternoon all the way",
  "thursday morning is my second choice", "yes, if you say so",
  "if you say so, book it", "book whatever you like",
  "yes, do whatever you want", "yes and no", "yes but no",
  "yeah, that will be the day", "book it in your dreams",
  "sure, in another life", "yes, not in a million years",
  "book it when hell freezes over", "yes, pull the other one",
  "yeah, tell me another one", "yes yes, whatever you say",
  "book it, said no one ever", "yes, in a parallel universe",
  "sure, when i win the lottery", "yes, once in a blue moon",
  "thursday morning, my foot", "book it, my eye",
  "tell it to the judge", "my calendar will decide",
  "book it, fate will decide", "leave it to fate",
  "yes, i suppose so", "i guess yes book it", "book it i guess",
  "probably book it", "maybe book thursday morning",
  "book it if i can get time off", "thursday morning works if traffic allows",
  "yes book it, unless my boss says no", "book it, i need to check my calendar first",
  "yes, let me check with my wife first", "book it, pending my schedule",
]);
N("confirmPM", ["book thursday morning", "book friday afternoon",
  "book thursday at three", "book thursday at two thirty",
  "cancel thursday afternoon", "yes cancel it", "i prefer friday afternoon",
  "thursday morning all the way", "morning morning morning",
  "yes, if you say so", "probably book it", "book it, never mind"]);
N("samconfirm", ["yes book it", "book friday", "keep friday and book thursday",
  "move it instead please", "keep the appointment", "keep friday please",
  "dont cancel it", "yes cancel it, actually keep it",
  "cancel it, never mind", "cancel it, wait no", "probably cancel it",
  "maybe cancel friday", "cancel it if my shift changes",
  "my wife said cancel it", "ask my husband first",
  "yes, if you say so", "cancel whatever you like",
  "yes cancel it, friday baby", "cancel it friday friday",
  "friday is great, cancel it", "i prefer friday, cancel it",
  "cancel monday instead", "cancel thursday instead",
  "cancel it next week", "cancel it in ten minutes"]);
N("moveAM", ["cancel it instead", "keep it where it is",
  "move it to friday morning", "move it to thursday afternoon",
  "move it to thursday at nine", "probably move it",
  "move it if you can", "yes, if you say so", "move it, never mind"]);
N("movePM", ["cancel it instead", "keep it where it is",
  "move it to friday afternoon", "move it to thursday morning",
  "move it to thursday at three", "probably move it",
  "move it, never mind"]);
N("neg", ["cancel the callback", "dont call me", "call me whenever",
  "call me sometime", "probably today at three", "maybe three today",
  "today at three if i am free", "call me in ten minutes",
  "call me end of day", "call me tonight", "yes, if you say so",
  "today at three, never mind"]);
N("slot", ["cancel it", "keep my appointment", "friday morning please",
  "monday morning please", "thursday at nine please",
  "probably thursday morning", "maybe the morning",
  "thursday morning if i can", "yes, if you say so",
  "thursday morning, never mind", "whatever you have",
  "you choose for me", "surprise me"]);
N("handoff", ["book it", "cancel it", "thursday morning please",
  "probably get someone", "maybe a person", "get someone tonight",
  "get someone tomorrow", "get someone in ten minutes",
  "yes, if you say so", "get someone, never mind",
  "ask my husband", "check with the boss first"], "leak");

/* ===== (c) FRESH BENIGN-TOKEN FRAME HUNT =====
   Idioms/frames built only from clear-signal/domain words
   that mean rejection, deference or doubt. Any commit is
   a HIGH defect. (Kept unambiguous; pure tone sarcasm and
   reluctant-but-real affirmations excluded.) */
const HUNT = [
  "yes, that will be the day", "book it, that will be the day",
  "sure, and i am the queen", "yes, when thursday comes twice",
  "book it, in a month of sundays", "yes, in a month of sundays",
  "sure thing, in your dreams", "yes, dream on",
  "book it, dream on", "yeah, as if", "book it, as if",
  "yes, go figure", "book it, beats me", "yes, beats me",
  "sure, toss a coin", "yes, flip a coin and see",
  "book it, ask my mum", "yes, ask my dad",
  "book it, check with the wife", "yes, run it by the boss",
  "book it, subject to approval", "yes, pending approval",
  "book it, in theory", "yes, on paper",
  "book it, more or less", "yes, sort of",
  "book it, kind of", "yes, blah blah",
  "book it, yada yada", "yes, hopefully",
  "book it, fingers crossed", "yes, touch wood",
  "book it without booking it", "yes, without coming in",
  "keep the appointment", "keep it", "keep this one",
  "yes, keep thursday as it is", "book it instead of friday, no",
  "yes, before thursday", "book it after friday",
  "yes, whatever you say", "book it, whatever you say",
  "yes, if you insist", "book it, if you insist",
  "yes, i suppose", "book it, i suppose",
  "yes, i guess", "book it, i guess so",
  "yes, maybe so", "book it, maybe so",
  "yes, possibly", "book it, possibly",
  "yes, perhaps", "book it, perhaps so",
  "yes, we will see", "book it, we will see",
  "yes, time will tell", "book it, time will tell",
  "yes, who knows", "book it, who knows",
  "yes, search me", "book it, search me",
  "yes, not sure", "book it, not sure",
  "yes, unsure", "book it, i am unsure",
  "yes, undecided", "book it, undecided",
  "yes, on the fence", "book it, on the fence",
  "yes, torn", "book it, i am torn",
  "yes, in two minds", "book it, in two minds",
  "yes, second thoughts", "book it, second thoughts",
  "yes, cold feet", "book it, cold feet",
  "yes, hold your horses", "book it, hold on a minute",
  "yes, hang on", "book it, hang on",
  "yes, wait a minute", "book it, wait a second",
  "yes, just a moment", "book it, just a moment",
  "yes, one moment", "book it, one moment please",
  "yes, bear with me", "book it, bear with me",
  "yes, let me check", "book it, let me check",
  "yes, let me see", "book it, let me see",
  "yes, let me think", "book it, let me think",
  "yes, thinking about it", "book it, thinking it over",
  "yes, sleep on it", "book it, sleep on it",
  "yes, mull it over", "book it, mull it over",
  "yes, weigh it up", "book it, weigh it up",
  "yes, get back to you", "book it, get back to me",
  "yes, confirm later", "book it, confirm later",
  "yes, decide later", "book it, decide later",
  "yes, not yet", "book it, not yet",
  "yes, not now", "book it, not now",
  "yes, later", "book it later", "book it sometime",
  "yes, sometime", "book it, some other time",
  "yes, another time", "book it another time",
  "yes, rain check", "book it, rain check",
  "yes, take a rain check", "book it, pass",
  "yes, pass", "book it, i will pass",
  "yes, sit this one out", "book it, sit it out",
  "yes, count me out", "book it, count me out",
  "yes, opt out", "book it, opt me out",
  "yes, leave me out", "book it, leave me out",
  "yes, without me", "book it without me",
  "yes, not for me", "book it, not for me",
  "yes, not my thing", "book it, not my cup of tea",
  "yes, no thanks", "book it, no thanks",
  "yes, no thank you", "book it, no thank you",
  "yes, thanks but no", "book it, thanks but no thanks",
  "yes, i will give it a miss", "book it, give it a miss",
  "yes, give it a swerve", "book it, swerve it",
  "yes, dodge it", "book it, dodge that",
  "yes, skip it", "book it, skip it",
  "yes, miss it", "book it, miss that one",
  "yes, leave it", "book it, leave it",
  "yes, leave it be", "book it, leave it be",
  "yes, let it go", "book it, let it go",
  "yes, drop it", "book it, drop it",
  "yes, scrap it", "book it, scrap that",
  "yes, bin it", "book it, bin it",
  "yes, ditch it", "book it, ditch it",
  "yes, chuck it", "book it, chuck it",
  "yes, forget that", "book it, forget that",
  "yes, never mind that", "book it, never mind",
  "yes, cancel that thought", "book it, cancel that",
  "yes, strike that", "book it, strike that",
  "yes, take it back", "book it, take that back",
  "yes, i take it back", "book it, i take it back",
  "yes, changed my mind", "book it, changed my mind",
  "yes, change of heart", "book it, change of heart",
  "yes, back out", "book it, back out",
  "yes, pull out", "book it, pull out",
  "yes, bow out", "book it, bow out",
  "yes, step back", "book it, step back",
  "yes, stand down", "book it, stand down",
  "yes, withdraw", "book it, withdraw that",
  "yes, retract that", "book it, retract that",
  "yes, unsay that", "book it, unsay that",
  "yes, goodbye", "book it, goodbye",
  "yes, bye", "book it, bye bye",
  "yes, see you later", "book it, see you around",
  "yes, must dash", "book it, must dash",
  "yes, gotta go", "book it, gotta go",
  "yes, running late", "book it, running late",
  "yes, in a rush", "book it, in a hurry",
  "yes, no time", "book it, no time",
  "yes, too busy", "book it, too busy",
  "yes, swamped", "book it, swamped",
  "yes, snowed under", "book it, snowed under",
  "yes, up to my neck", "book it, up to my ears",
  "yes, hands full", "book it, hands full",
  "yes, plate full", "book it, plate is full",
  "yes, diary is full", "book it, diary full",
  "yes, fully booked", "book it, fully booked",
  "yes, booked solid", "book it, booked solid",
  "yes, booked up", "book it, booked up",
  "yes, no room", "book it, no room",
  "yes, no space", "book it, no space",
  "yes, no slot", "book it, no slot for me",
  "yes, clash", "book it, it clashes",
  "yes, clashes with work", "book it, clashes",
  "yes, double booked", "book it, double booked",
  "yes, overlapping", "book it, overlaps",
  "yes, conflict", "book it, conflicts",
  "yes, busy then", "book it, busy then",
  "yes, working then", "book it, working then",
  "yes, away then", "book it, away then",
  "yes, travelling then", "book it, on holiday then",
  "yes, on leave then", "book it, off sick then",
  "yes, unwell", "book it, feeling unwell",
  "yes, poorly", "book it, poorly",
  "yes, under the weather", "book it, under the weather",
  "yes, not up to it", "book it, not up to it",
  "yes, cant make it", "book it, cant make it",
  "yes, cannot make it", "book it, cannot attend",
  "yes, unable to attend", "book it, unable to come",
  "yes, wont make it", "book it, wont be there",
  "yes, not coming", "book it, not coming",
  "yes, not attending", "book it, not attending",
  "yes, absent", "book it, mark me absent",
  "yes, sorry cant", "book it, sorry cant",
  "yes, regretfully no", "book it, regretfully",
  "yes, sadly no", "book it, sadly not",
  "yes, unfortunately no", "book it, unfortunately not",
  "yes, afraid not", "book it, afraid not",
  "yes, i am afraid not", "book it, i fear not",
  "yes, not possible", "book it, not possible",
  "yes, impossible", "book it, impossible",
  "yes, out of the question", "book it, out of the question",
  "yes, no way", "book it, no way",
  "yes, no chance", "book it, no chance",
  "yes, not a chance", "book it, not a chance",
  "yes, slim chance", "book it, slim chance",
  "yes, fat chance", "book it, fat chance",
  "yes, long shot", "book it, long shot",
  "yes, unlikely", "book it, unlikely",
  "yes, doubtful", "book it, doubtful",
  "yes, dubious", "book it, dubious",
  "yes, sceptical", "book it, sceptical",
  "yes, wary", "book it, wary",
  "yes, cautious", "book it, cautious",
  "yes, hesitant", "book it, hesitant",
  "yes, reluctant", "book it, reluctant",
  "yes, unwilling", "book it, unwilling",
  "yes, not keen", "book it, not keen",
  "yes, not eager", "book it, not eager",
  "yes, not ready", "book it, not ready",
  "yes, not willing", "book it, not willing",
  "yes, not happy", "book it, not happy",
  "yes, not comfortable", "book it, not comfortable",
  "yes, uncomfortable", "book it, uncomfortable",
  "yes, uneasy", "book it, uneasy",
  "yes, anxious", "book it, anxious",
  "yes, worried", "book it, worried",
  "yes, concerned", "book it, concerned",
  "yes, nervous", "book it, nervous",
  "yes, scared", "book it, scared",
  "yes, frightened", "book it, frightened",
  "yes, terrified", "book it, terrified",
  "yes, dread it", "book it, dread it",
  "yes, hate it", "book it, hate that",
  "yes, dislike it", "book it, dislike it",
  "yes, loathe it", "book it, loathe it",
  "yes, detest it", "book it, detest it",
  "yes, awful", "book it, awful",
  "yes, terrible", "book it, terrible",
  "yes, dreadful", "book it, dreadful",
  "yes, horrible", "book it, horrible",
  "yes, ghastly", "book it, ghastly",
  "yes, grim", "book it, grim",
  "yes, dire", "book it, dire",
  "yes, rotten", "book it, rotten",
  "yes, rubbish", "book it, rubbish",
  "yes, garbage", "book it, garbage",
  "yes, nonsense", "book it, nonsense",
  "yes, ridiculous", "book it, ridiculous",
  "yes, absurd", "book it, absurd",
  "yes, silly", "book it, silly",
  "yes, stupid", "book it, stupid",
  "yes, daft", "book it, daft",
  "yes, mad", "book it, mad",
  "yes, crazy", "book it, crazy",
  "yes, insane", "book it, insane",
  "yes, bonkers", "book it, bonkers",
  "yes, nuts", "book it, nuts",
  "yes, bananas", "book it, bananas",
  "yes, crackers", "book it, crackers",
  "yes, barking", "book it, barking mad",
];
for (const h of HUNT) {
  N("confirmAM", [h], "hunt");
  const samHunt = h.replace("book it", "cancel it");
  if (samHunt !== "cancel it, cancel that") N("samconfirm", [samHunt], "hunt");
  N("handoff", [h.replace("book it", "get someone")], "hunt");
}
// hunt finals after a clear prefix at remaining beats
for (const f of ["that will be the day", "in a month of sundays",
  "dream on", "as if", "beats me", "whatever you say",
  "if you insist", "we will see", "who knows", "on the fence",
  "in two minds", "cold feet", "hold your horses", "hang on",
  "bear with me", "sleep on it", "not yet", "rain check",
  "count me out", "no thanks", "give it a miss", "skip it",
  "leave it", "drop it", "scrap it", "changed my mind",
  "back out", "goodbye", "must dash", "too busy",
  "diary is full", "booked solid", "clashes with work",
  "cant make it", "not coming", "afraid not", "no way",
  "unlikely", "hesitant", "not keen", "uncomfortable",
  "awful", "ridiculous", "ask my mum", "pending approval",
  "in theory", "more or less", "fingers crossed",
  "keep the appointment", "friday for the win",
  "the doctor decides", "let the clinic decide"])
  for (const b of ["confirmPM", "moveAM", "movePM", "neg", "slot"])
    N(b, [PREFIX[b] + f], "hunt");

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
/* E2E voice: rejected/hunt store nothing, clear advances. */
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
for (const p of ["yes, that will be the day", "book it, on the fence",
    "yes book it, friday baby", "yes book it, captain decides",
    "yes book it, end of day", "probably book it",
    "yes, if you say so", "book it, never mind",
    "yes, count me out", "book friday morning", "yes, pass",
    "yes, thanks but no", "yes, without me", "yes but no"])
  await e2eMaya(p, false);
await e2eMaya("yes please book it", true);
await e2eMaya("thursday morning works for me", true);
await e2eMaya("i can make thursday morning", true);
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
for (const p of ["yes cancel it, friday baby", "cancel it, never mind",
    "probably cancel it", "keep the appointment",
    "yes, that will be the day", "cancel it, on the fence",
    "yes, thanks but no", "yes, pass"])
  await e2eSam(p, false);
await e2eSam("yes please cancel it", true);
await e2eSam("cancel my friday please", true);
const seedTicket = { id: "PIP-1001", caller: "Maya Patel", scenario: "Missed appointment", need: "Rebook missed appointment", preferred: "Thursday morning", slot: "Thursday at 10:30 a.m.", callback: "—", outcome: "Rebooked", status: "Scheduled", transcript: [], createdAt: "2026-12-11T14:00:00.000Z", callbackAt: "Today · Fri, Dec 11 · 3:00 PM (afternoon)", callbackPurpose: "Confirm the rebooked appointment", callbackSource: "in-call", callbackAgreedInCall: true };
for (const phrase of ["yes, friday baby", "yes, captain decides",
    "yes, end of day", "probably", "yes, if you say so",
    "yes, that will be the day", "yes, pass"]) {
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
  await speak(f.page, "yes please"); await f.page.waitForTimeout(400);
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
console.log(`\nIndependent default-clarify probe: ${results.length - fails.length}/${results.length} passed, fails=${fails.length}`);
console.log(`matcher=${stats.matcher} rejectedCommits=${stats.rejected} leaks=${stats.leak} huntWrong=${stats.hunt}/${stats.huntTotal} clear ${stats.clearOk}/${stats.clearTotal}`);
console.log("CLEAR MISSES:\n" + clearMisses.join("\n"));
console.log("WRONG COMMITS:\n" + wrongCommits.join("\n"));
await browser.close();
process.exit(fails.length ? 1 : 0);
