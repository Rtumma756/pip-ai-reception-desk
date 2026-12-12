// Phase 8 D-19 fix-round builder probe: benign-word withdrawal/doubt
// finals must never commit the rejected value. Every benign
// affirmation is paired with its antonym guard (count me in/out,
// thumbs up/down, green/red light, seal/break the deal, agreed/
// disagree, roger/negative, crack/carry on/off, roll/roll back);
// out-family, in-or-out tag, change-nothing keep, open/half/off
// doubt, call-the-whole-thing-off and push-it-out defer clarify at
// every beat. Benign vocabulary expanded (I am in / book me in /
// agreed / seal the deal / copy that / get me booked / make the
// booking / finalise it / wrap it up / perfecto; commit rate
// measured). Includes every D-19 example from the independent D-18
// re-QA, fresh doubt/withdrawal forms across all beats, antonym-pair
// audit, fresh leaks, fresh clear forms, corrections/alternatives,
// and E2E checks (count-me-out confirm stores/advances nothing,
// change-nothing cancel-confirm stays, clear speech completes).
// D-17/D-18 probes run separately on the same build. Headless,
// stubbed SpeechRecognition — no mic, real audio never claimed.
// Run: node scripts/verify-phase8-d19-fixround.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3127";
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
  await page.waitForFunction(() => typeof window.__pipMatchSpeech === "function", null, { timeout: 15000 });
  return { ctx, page };
}
const tickets = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("pip-tickets-v1") || "[]"));
const match = (page, spoken) => page.evaluate((s) => window.__pipMatchSpeech(s), spoken);
let clearTotal = 0, clearOk = 0;
async function matrix(page, label, cases, { clear = false } = {}) {
  for (const [spoken, want] of cases) {
    const got = await match(page, spoken);
    const ok = want === null ? got === null
      : want === "*" ? got !== null
      : want.startsWith("~") ? (got ?? "").includes(want.slice(1))
      : got === want;
    if (clear) { clearTotal++; if (ok) clearOk++; }
    check(`${label} "${spoken}" -> ${want}`, ok, `got ${JSON.stringify(got)}`);
  }
}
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

const byBeat = (arr, beat) => arr.filter(([b]) => b === beat).map(([, s, w]) => [s, w ?? null]);
const N = (beat, arr) => arr.map((s) => [beat, s, null]);
const S = (beat, arr) => arr.map((s) => [beat, s, "*"]);
/* Every D-19 example from the independent D-18 re-QA. */
const qa = [
 ...N("confirm",["yes book it, count me out","yes book it, I want out","yes book it, opt me out","yes book it, sign me out","book it, in or out","yes book it, in or out","keep it open","yes book it, I am half in","yes book it, I am only half in","yes book it, half in half out","yes book it, something feels off","yes book it, it feels off","yes book it, call the whole thing off","yes book it, push it out","count me out","I am out"]),
 ...N("slot",["Thursday morning, count me out","Thursday morning, I am out","Thursday morning, in or out","Thursday morning, keep it open","Thursday morning, something feels off","Thursday morning, push it out","leave me out","keep my options open","leave it open please","call it off"]),
 ...N("samconfirm",["yes, count me out","yes, change nothing","yes, do not change anything","change nothing","yes, nothing changes","yes, keep everything","yes, everything stays"]),
 ...N("sam",["cancel it, change nothing"]),
 ...N("moveconfirm",["yes move it, change nothing"]),
 ...N("handoff",["yes get someone, count me out"]),
 ...N("neg",["today at three, in or out"]),
 ...S("confirm",["I am in","book me in","get me booked","make the booking","finalise it","wrap it up","seal the deal","agreed","I agree","copy that","perfecto","count me in","sign me up","put me down for it","go ahead and book","done deal","affirmative","roger that","grand","sound"]),
 ["sam","could you cancel it","Cancel it, please"],
 ["jintent","another visit please","*"],
];
/* Fresh doubt/withdrawal/negation finals, all beats (zero rejected
   commits): antonym/withdrawal finals after each beat's value. */
const finals = ["count me out","sign me out","opt me out","leave me out","cross me off","i am out","i want out","bow out","walk away","step back","in or out","yes or no","on or off","change nothing","nothing changes","keep it open","leave it open","half in","half in half out","something feels off","it feels wrong","call the whole thing off","call it off","push it out","thumbs down","red light","negative","i disagree","no deal","break the deal","roll back","hold fire","go back","lock it out","crack off","carry off","hang up","do not book it","never mind","table it","are we sure"];
const beatPrefix = { confirm:"yes book it", slot:"Thursday morning", sam:"cancel it", samconfirm:"yes cancel it", moveconfirm:"yes move it", neg:"today at three", neg2:"tomorrow at three", handoff:"yes get someone", intent:"I missed my appointment", name:"Maya Patel", ref:"ends in two", jintent:"first visit", jname:"Jordan Lee", jslot:"Thursday morning", samintent:"I need to change my appointment" };
const doubt = [];
for (const [beat, prefix] of Object.entries(beatPrefix))
  finals.forEach((f, i) => { if ((i + beat.length) % 3 === 0) doubt.push([beat, `${prefix}, ${f}`, null]); });
/* Antonym-pair audit: clear affirmation commits, antonym clarifies. */
const antonym = [
 ...S("confirm",["count me in","sign me up","lock it in","thumbs up","green light","seal the deal","agreed","roger that","crack on","carry on","lets roll","fire away","go ahead","done deal","i accept","proceed","book me in","i am in","seal it","wrap it up","finalise it","copy that","affirmative","put me down"]),
 ...N("confirm",["count me out","sign me out","lock it out","thumbs down","red light","break the deal","i disagree","negative","crack off","carry off","roll back","hold fire","go back","no deal","reject it","halt","book me out","i am out","unseal it","do not wrap it up","do not finalise it","do not copy that","not agreed","deal is off","hang up"]),
 ...S("handoff",["put me through","keep going","count me in","agreed"]),
 ...N("handoff",["hang up","count me out","negative","thumbs down"]),
];
/* Fresh leaks built from the new benign vocabulary (expect clarify). */
const leaks = [
 ...N("slot",["agreed if my shift allows Thursday morning","seal the deal subject to approval Thursday morning","copy that, check with my boss Thursday morning","book me in pencil Thursday morning","i am in for now Thursday morning","finalise it when i check Thursday morning","perfecto maybe Thursday morning","agreed tentatively Thursday morning","would wrap it up Thursday morning","could seal the deal Thursday morning","book my wife in Thursday morning","seal the deal for her Thursday morning","agreed, run it by my manager Thursday morning","book me in for now Thursday morning","i agree in principle Thursday morning","make the booking if possible to change later Thursday morning","wrap it up later Thursday morning","get me booked provisionally Thursday morning","copy that, pending approval Thursday morning","i am in depending on work Thursday morning"]),
 ...N("confirm",["agreed if my shift allows","seal the deal subject to approval","copy that, check with my boss","i am in for now","finalise it when i check","perfecto maybe","would wrap it up","could seal the deal","agreed, run it by my manager","book me in for now","i agree in principle","wrap it up later","get me booked provisionally","copy that pending approval","i am in depending on work","seal the deal for her","book my wife in","agreed tentatively","finalise it subject to confirmation","make the booking, i can change it later"]),
 ...N("sam",["could cancel it if my shift allows","agreed, cancel it subject to approval","seal the deal, cancel it for her","would cancel it","copy that, check with my boss, cancel it"]),
 ...N("neg",["agreed if my shift allows today at three","seal the deal for now today at three","copy that pending approval today at three","would wrap it up today at three","i am in depending on work today at three"]),
 ...N("handoff",["agreed, get someone subject to approval","copy that, check with my boss, get someone","would get someone","seal the deal for her, get someone","i am in for now, get someone"]),
 ...N("intent",["i missed my appointment subject to approval","agreed, i missed my appointment if my shift allows","copy that, check with my boss, rebook"]),
 ...N("name",["maya patel subject to approval","agreed maya patel for her","copy that, check with my boss, maya patel"]),
 ...N("ref",["ends in two subject to approval","agreed ends in two for her","copy that pending approval ends in two"]),
];
/* Fresh clear speech (expect commit; rate measured). */
const clear = [
 ...S("confirm",["i am in","i am in please","book me in","book me in please","get me booked","make the booking","finalise it","finalize it","wrap it up","seal the deal","agreed","i agree","copy that","perfecto","yes agreed","agreed yes please","seal the deal please","copy that thanks","book me in then","wrap it up please","finalise it please","get me booked please","make the booking please","i agree please","perfecto please","agreed thanks","copy that please","seal the deal thanks","book me in thanks","i am in thanks","wrap it up thanks"]),
 ...S("samconfirm",["agreed","seal the deal","copy that","i am in","finalise it","wrap it up","perfecto","yes agreed","could you cancel it","can you cancel it","would you cancel it please"]),
 ...S("moveconfirm",["agreed","seal the deal","copy that","i am in","finalise it","wrap it up","perfecto","could you move it","can you move it please"]),
 ...S("neg",["agreed","seal the deal","copy that","i am in","book me in","finalise it","wrap it up","perfecto","agreed today at three","copy that three please"]),
 ...S("neg2",["agreed","seal the deal","copy that","i am in","perfecto"]),
 ...S("handoff",["agreed","seal the deal","copy that","i am in","perfecto","get me booked","finalise it","wrap it up"]),
 ["slot","book me in Thursday morning","Thursday morning works"],["slot","book me in for Thursday afternoon","Thursday afternoon"],
 ["slot","seal the deal Thursday morning","Thursday morning works"],["slot","agreed Thursday afternoon","Thursday afternoon"],
 ["slot","copy that Thursday morning","Thursday morning works"],["slot","i am in for Thursday morning","Thursday morning works"],
 ["slot","wrap it up Thursday afternoon","Thursday afternoon"],["slot","finalise it Thursday morning","Thursday morning works"],
 ["slot","get me booked Thursday afternoon","Thursday afternoon"],["slot","make the booking Thursday morning","Thursday morning works"],
 ["slot","perfecto Thursday afternoon","Thursday afternoon"],["slot","i agree Thursday morning","Thursday morning works"],
 ["slot","could you book Thursday morning","Thursday morning works"],["slot","can we do Thursday afternoon","Thursday afternoon"],
 ["sam","could you cancel it","Cancel it, please"],["sam","can you cancel it please","Cancel it, please"],
 ["sam","would you cancel it","Cancel it, please"],["sam","could we cancel it","Cancel it, please"],
 ["sam","could you move it to Thursday morning","Move it to Thursday morning"],["sam","can you move it to Thursday afternoon","Move it to Thursday afternoon"],
 ["sam","agreed cancel it","Cancel it, please"],["sam","seal the deal move it to Thursday morning","Move it to Thursday morning"],
 ...S("intent",["i missed my appointment","i need to rebook","agreed i missed my appointment","copy that rebook please"]),
 ...S("name",["maya patel","its maya","agreed maya patel","copy that maya patel"]),
 ...S("ref",["ends in two","1042","agreed ends in two","copy that ends in three"]),
 ...S("jintent",["first visit","new patient","another visit please","another appointment please","i am new here","agreed first visit"]),
 ...S("jname",["jordan lee","its jordan","agreed jordan lee"]),
 ["jslot","book me in Thursday morning","*"],["jslot","seal the deal Thursday afternoon","*"],["jslot","agreed Thursday morning","*"],["jslot","copy that Thursday afternoon","*"],
 ...S("samintent",["i need to change my appointment","i need to reschedule","agreed change my appointment"]),
];
/* Corrections / alternatives / superseded doubt: final segment wins. */
const corr = [
 ["confirm","count me out, actually yes book it","*"],["confirm","half in, actually yes book it","*"],
 ["confirm","in or out, actually book it","*"],["confirm","keep it open, actually yes book it","*"],
 ["confirm","push it out, actually yes book it","*"],["confirm","are we sure, actually yes book it","*"],
 ["samconfirm","change nothing, actually cancel it","Yes, cancel it"],["samconfirm","keep it, actually cancel it","Yes, cancel it"],
 ["slot","half in, actually Thursday afternoon","Thursday afternoon"],["slot","count me out, actually Thursday morning","Thursday morning works"],
 ["slot","Thursday morning no afternoon","Thursday afternoon"],["slot","not Thursday morning, Thursday afternoon instead","Thursday afternoon"],
 ["slot","book Thursday afternoon, do not book Thursday morning","Thursday afternoon"],["slot","Thursday morning, not afternoon","Thursday morning works"],
 ["slot","scrap Thursday morning, Thursday afternoon","Thursday afternoon"],["confirm","book it, do not cancel it","*"],
 ["sam","cancel it no move it to Thursday morning","Move it to Thursday morning"],["sam","move it to Thursday morning no cancel it","Cancel it, please"],
 ["handoff","get someone no keep going","No, let's keep going"],["handoff","count me out, actually get someone","*"],
 ["neg","ten no three","~3:00"],["ref","not 1042, 1043","It ends in 3 — 1043"],
 ["intent","i need to rebook, actually i missed my appointment","I missed my appointment"],
 ["confirm","seal the deal, actually yes book it","*"],["slot","agreed Thursday morning actually Thursday afternoon","Thursday afternoon"],
];

/* ---- A: Maya intent/name/ref/slot/confirm/negotiation ---- */
{
  const { ctx, page } = await newPage({});
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.waitForTimeout(250);
  const beatsA = [
    ["intent", "I missed my appointment"], ["name", "Maya Patel"],
    ["ref", "It ends in 2 — 1042"], ["slot", null], ["confirm", null], ["neg", null],
  ];
  for (const [beat, next] of beatsA) {
    await matrix(page, `${beat} D-19 QA`, byBeat(qa, beat));
    await matrix(page, `${beat} doubt/withdrawal-final`, byBeat(doubt, beat));
    await matrix(page, `${beat} antonym`, byBeat(antonym, beat));
    await matrix(page, `${beat} leaks`, byBeat(leaks, beat));
    await matrix(page, `${beat} clear`, byBeat(clear, beat), { clear: true });
    await matrix(page, `${beat} corrections`, byBeat(corr, beat));
    if (beat === "slot") {
      for (const phrase of ["Thursday morning, count me out", "Thursday morning, in or out", "Thursday morning, push it out"]) {
        await speak(page, phrase);
        const body = await page.locator("body").innerText();
        check(`voice slot '${phrase}' stays + clarify`, body.includes("Thursday morning works") && /didn't match/.test(body));
      }
      await speak(page, "book me in Thursday morning");
      await page.waitForTimeout(300);
      const body = await page.locator("body").innerText();
      check("voice clear book-me-in advances to confirm", body.includes("Yes, that's perfect"));
    } else if (beat === "confirm") {
      const before = await tickets(page);
      await speak(page, "yes book it, count me out");
      await page.waitForTimeout(300);
      let body = await page.locator("body").innerText();
      let ts = await tickets(page);
      check("voice D-19 count-me-out confirm stays on confirm beat",
        body.includes("Yes, that's perfect") && /didn't match/.test(body) && !body.includes("Would a callback"));
      check("voice D-19 count-me-out confirm: nothing stored/advanced",
        JSON.stringify(ts.map((t) => [t.status, t.slot, t.callbackAt ?? null])) ===
        JSON.stringify(before.map((t) => [t.status, t.slot, t.callbackAt ?? null])),
        JSON.stringify(ts.map((t) => [t.status, t.slot])));
      await speak(page, "yes book it, half in half out");
      await page.waitForTimeout(300);
      body = await page.locator("body").innerText();
      check("voice half-in confirm stays", body.includes("Yes, that's perfect") && /didn't match/.test(body));
      await speak(page, "seal the deal");
      await page.waitForTimeout(400);
      body = await page.locator("body").innerText();
      check("voice seal-the-deal confirms to negotiation", body.includes("Would a callback today at 3:00 p.m."));
      ts = await tickets(page);
      check("voice clear flow stored Thursday 10:30 slot",
        ts.some((t) => /10:30/.test(t.slot || "")), JSON.stringify(ts.map((t) => [t.status, t.slot])));
    } else if (beat === "neg") {
      const before = await tickets(page);
      for (const phrase of ["today at three, in or out", "yes, count me out", "agreed, change nothing"]) {
        await speak(page, phrase);
        const body = await page.locator("body").innerText();
        check(`voice neg '${phrase}' stays + clarify`,
          body.includes("Would a callback today at 3:00 p.m.") && /didn't match/.test(body));
      }
      let ts = await tickets(page);
      check("voice neg doubt: no callback/status change",
        JSON.stringify(ts.map((t) => [t.status, t.callbackAt ?? null])) === JSON.stringify(before.map((t) => [t.status, t.callbackAt ?? null])),
        JSON.stringify(ts.map((t) => [t.status, t.callbackAt])));
      await speak(page, "agreed");
      await page.waitForTimeout(400);
      ts = await tickets(page);
      check("voice neg clear agreed stores today-3 callback",
        ts.some((t) => t.callbackSource === "in-call" && /3:00/.test(t.callbackAt || "")),
        JSON.stringify(ts.map((t) => [t.status, t.callbackAt, t.callbackSource])));
    } else if (next) {
      await page.getByRole("button", { name: next, exact: true }).click();
      await page.waitForTimeout(200);
    }
  }
  await ctx.close();
}
/* ---- B: negotiation, tomorrow offer ---- */
{
  const { ctx, page } = await newPage({ fixed: "2026-12-11T20:00:00Z" });
  await mayaToNegotiation(page);
  const body0 = await page.locator("body").innerText();
  check("neg2 offer is tomorrow 3pm", body0.includes("Would a callback tomorrow at 3:00 p.m."));
  await matrix(page, "neg2 D-19 QA", byBeat(qa, "neg2"));
  await matrix(page, "neg2 doubt/withdrawal", byBeat(doubt, "neg2"));
  await matrix(page, "neg2 clear", byBeat(clear, "neg2"), { clear: true });
  await speak(page, "tomorrow at three, count me out");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  check("voice neg2 count-me-out stays + clarify", body.includes("Would a callback tomorrow at 3:00 p.m.") && /didn't match/.test(body));
  await speak(page, "copy that");
  await page.waitForTimeout(400);
  const ts = await tickets(page);
  check("voice neg2 clear copy-that stores callback",
    ts.some((t) => t.callbackSource === "in-call" && /3:00/.test(t.callbackAt || "")),
    JSON.stringify(ts.map((t) => [t.status, t.callbackAt, t.callbackSource])));
  await ctx.close();
}
/* ---- C: Sam branch + cancel-confirm + move-confirm ---- */
{
  const { ctx, page } = await newPage({});
  await page.locator(".scenario-card").nth(2).click();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.waitForTimeout(250);
  await matrix(page, "samintent doubt", byBeat(doubt, "samintent"));
  await matrix(page, "samintent clear", byBeat(clear, "samintent"), { clear: true });
  await page.getByRole("button", { name: "I need to change my appointment", exact: true }).click();
  await page.getByRole("button", { name: "Sam Rivera", exact: true }).click();
  await page.waitForTimeout(250);
  await matrix(page, "sam D-19 QA", byBeat(qa, "sam"));
  await matrix(page, "sam doubt/withdrawal", byBeat(doubt, "sam"));
  await matrix(page, "sam leaks", byBeat(leaks, "sam"));
  await matrix(page, "sam clear", byBeat(clear, "sam"), { clear: true });
  await matrix(page, "sam corrections", byBeat(corr, "sam"));
  await speak(page, "cancel it, change nothing");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  let ts = await tickets(page);
  check("voice sam change-nothing stays, not cancelled",
    /didn't match/.test(body) && ts.every((t) => t.status !== "Cancelled"),
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await speak(page, "could you cancel it");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice sam could-you-cancel advances to cancel-confirm", body.includes("Yes, cancel it"));
  await matrix(page, "samconfirm D-19 QA", byBeat(qa, "samconfirm"));
  await matrix(page, "samconfirm doubt/withdrawal", byBeat(doubt, "samconfirm"));
  await matrix(page, "samconfirm clear", byBeat(clear, "samconfirm"), { clear: true });
  await matrix(page, "samconfirm corrections", byBeat(corr, "samconfirm"));
  await speak(page, "yes, change nothing");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  ts = await tickets(page);
  check("voice cancel-confirm change-nothing stays, not cancelled",
    body.includes("Yes, cancel it") && /didn't match/.test(body) && ts.every((t) => t.status !== "Cancelled"),
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await speak(page, "yes, do not change anything");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  ts = await tickets(page);
  check("voice cancel-confirm do-not-change stays, not cancelled",
    body.includes("Yes, cancel it") && ts.every((t) => t.status !== "Cancelled"));
  await ctx.close();
}
{
  const { ctx, page } = await newPage({});
  await page.locator(".scenario-card").nth(2).click();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.getByRole("button", { name: "I need to change my appointment", exact: true }).click();
  await page.getByRole("button", { name: "Sam Rivera", exact: true }).click();
  await page.getByRole("button", { name: "Move it to Thursday morning", exact: true }).click();
  await page.waitForTimeout(250);
  await matrix(page, "moveconfirm D-19 QA", byBeat(qa, "moveconfirm"));
  await matrix(page, "moveconfirm doubt/withdrawal", byBeat(doubt, "moveconfirm"));
  await matrix(page, "moveconfirm clear", byBeat(clear, "moveconfirm"), { clear: true });
  await speak(page, "yes move it, change nothing");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice move-confirm change-nothing stays + clarify", /didn't match/.test(body));
  await ctx.close();
}
/* ---- D: Jordan intent/name/slot ---- */
{
  const { ctx, page } = await newPage({});
  await page.locator(".scenario-card").nth(1).click();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.waitForTimeout(250);
  await matrix(page, "jintent D-19 QA", byBeat(qa, "jintent"));
  await matrix(page, "jintent doubt/withdrawal", byBeat(doubt, "jintent"));
  await matrix(page, "jintent clear", byBeat(clear, "jintent"), { clear: true });
  await speak(page, "another visit please");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  check("voice jordan another-visit advances to name", body.includes("Jordan Lee"));
  await matrix(page, "jname doubt", byBeat(doubt, "jname"));
  await matrix(page, "jname clear", byBeat(clear, "jname"), { clear: true });
  await page.getByRole("button", { name: "Jordan Lee", exact: true }).click();
  await page.waitForTimeout(250);
  await matrix(page, "jslot doubt/withdrawal", byBeat(doubt, "jslot"));
  await matrix(page, "jslot clear", byBeat(clear, "jslot"), { clear: true });
  await speak(page, "Thursday morning, count me out");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice jordan count-me-out stays + clarify", /didn't match/.test(body));
  await speak(page, "book me in Thursday morning");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice jordan book-me-in advances to confirm", body.includes("Yes, that's perfect"));
  await ctx.close();
}
/* ---- E: handoff ---- */
{
  const { ctx, page } = await newPage({});
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.getByRole("button", { name: "Speak to a person" }).click();
  await page.waitForTimeout(300);
  await matrix(page, "handoff D-19 QA", byBeat(qa, "handoff"));
  await matrix(page, "handoff doubt/withdrawal", byBeat(doubt, "handoff"));
  await matrix(page, "handoff antonym", byBeat(antonym, "handoff"));
  await matrix(page, "handoff leaks", byBeat(leaks, "handoff"));
  await matrix(page, "handoff clear", byBeat(clear, "handoff"), { clear: true });
  await matrix(page, "handoff corrections", byBeat(corr, "handoff"));
  await speak(page, "yes get someone, count me out");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice handoff count-me-out stays + clarify", /didn't match/.test(body));
  await ctx.close();
}
/* ---- F: callback scenes (seeded, stubbed voice) ---- */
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
  for (const phrase of ["yes, count me out", "yes, change nothing", "agreed, in or out", "copy that, half in"]) {
    await speak(page, phrase);
    const body = await page.locator(".callback-scene").innerText();
    check(`callback booked '${phrase}' stays`, /didn't match/.test(body));
  }
  let ts = await tickets(page);
  check("callback booked doubt: still Scheduled", ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt);
  await speak(page, "copy that");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("callback booked copy-that confirms", ts[0].status === "Resolved" && !!ts[0].callbackCompletedAt, ts[0].status);
  await ctx.close();
}
{
  const { ctx, page } = await newPage({ seed: [seedTicket({ slot: "—", preferred: "—", outcome: "Message taken" })] });
  await openCallback(page);
  for (const phrase of ["book Thursday, count me out", "agreed book Thursday, change nothing", "book Thursday, push it out"]) {
    await speak(page, phrase);
    const body = await page.locator(".callback-scene").innerText();
    check(`callback message '${phrase}' stays`, /didn't match/.test(body));
  }
  let ts = await tickets(page);
  check("callback message doubt: still Scheduled, no booking", ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt);
  await speak(page, "book me in Thursday");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("callback message clear book-me-in commits", !!ts[0].callbackCompletedAt || ts[0].status !== "Scheduled" || /Thursday/.test(JSON.stringify(ts[0])),
    JSON.stringify([ts[0].status, ts[0].slot, ts[0].outcome]));
  await ctx.close();
}
/* ---- G: 390px + console + clear-commit rate ---- */
{
  const { ctx, page } = await newPage({ width: 390 });
  await mayaToNegotiation(page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check("390px zero overflow at negotiation", overflow <= 0, String(overflow));
  await ctx.close();
}
const realErrors = consoleErrors.filter((e) => !/pip-demo\.gif|pip-mascot\.gif|Failed to load resource/.test(e));
check("zero in-app console/page errors", realErrors.length === 0, realErrors.join(" ; ").slice(0, 300));
console.log(`clear speech committed ${clearOk}/${clearTotal} (${clearTotal ? Math.round((100 * clearOk) / clearTotal) : 0}%)`);
check("clear-commit rate >= 90%", clearTotal > 0 && clearOk / clearTotal >= 0.9, `${clearOk}/${clearTotal}`);
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
await browser.close();
process.exit(failed.length ? 1 : 0);
