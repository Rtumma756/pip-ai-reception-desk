// Phase 8 D-17 fix-round builder probe: negation-final correction
// made vocabulary-independent (any correction/withdrawal final
// segment wins, whatever affirmed before it — zero rejected-value
// commits), residual benign-vocab leaks (third-party possessive +
// any noun, check-<noun>-first dependency, could/would/should +
// direct verb, registered-as name mediation), and over-clarification
// (undoubtedly/indeed, carry on/fire away, make it so, accept,
// enrol, earliest, o'clock, yes+name, did-not-show-up; commit rate
// measured). Includes every D-17 example from the independent D-16
// re-QA, 90+ fresh negation-final forms, 110+ fresh leaks, 140+
// fresh clear forms, corrections/distinct alternatives, and E2E
// checks (negation-final confirm stores/advances nothing, hedged
// slot stores nothing, clear speech completes). D-15/D-16 probes
// run separately on the same build. Headless, stubbed
// SpeechRecognition — no mic, real audio never claimed.
// Run: node scripts/verify-phase8-d17-fixround.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3115";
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
const N = (b, arr) => arr.map((s) => [b, s, null]);
const S = (b, arr) => arr.map((s) => [b, s, "*"]);
const byBeat = (arr, beat) => arr.filter(([b]) => b === beat).map(([, s, w]) => [s, w ?? null]);
const qa=[
 ["confirm","by all means, wait, do not book it",null],["confirm","go for it, hold on, is it better not to book",null],
 ["confirm","book it, actually hold off",null],["confirm","yes perfect, wait, hold off on booking",null],
 ["confirm","yes, actually scrap that booking",null],["samconfirm","yes, actually keep the appointment",null],
 ["ref","ends in three, actually do not put 1043",null],["intent","I missed my appointment, wait, I did not miss it",null],
 ["handoff","yes please, wait, do not put me through",null],
 ["confirm","by all means, do not book it",null],["confirm","of course, wait, do not book it",null],
 ["confirm","absolutely, wait, do not book it",null],["confirm","by all means, actually forget it",null],
 ["confirm","yes, hold off",null],["confirm","yes, scrap that",null],["confirm","yes, scrap it",null],
 ["confirm","yes, scrap the booking",null],["confirm","yes, drop that booking",null],
 ["samconfirm","yes cancel it, actually keep it",null],["samconfirm","yes, keep it please",null],
 ["sam","cancel it, actually keep my appointment",null],
 ["ref","ends in two, wait, do not write two",null],["ref","1042, actually scratch 1042",null],
 ["confirm","yes, is it better not to book",null],
 ...N("slot",["Thursday morning for his course","Thursday morning for their course","reserve Thursday afternoon for their shift","her course means Thursday morning","his shift means Thursday afternoon","her shift is Thursday morning","their register Thursday morning","proceed with her Thursday morning","Thursday morning fits her course","check my course first Thursday morning","check my shift first Thursday morning","check the register first Thursday morning","could register Thursday morning","could snag Thursday morning","could sort Thursday morning","could proceed Thursday morning","could jot Thursday morning","could diarise Thursday morning"]),
 ["neg","her shift means tomorrow at three",null],
 ...N("name",["she registered as Maya Patel","he registered as Maya Patel","the name on her course is Maya Patel","her register name is Maya Patel"]),
 ...S("confirm",["undoubtedly yes","indeed yes please","carry on please","carry on booking please","fire away please","fire away yes please","seal it please book it","make it so","make it happen","yes I accept","accepted please book it"]),
 ...S("slot",["enrol me Thursday morning","enroll me Thursday afternoon","pencil me in Thursday afternoon firmly","Thursday morning suits me down to the ground","Thursday morning works a treat","earliest please","two o clock Thursday please"]),
 ["name","yes Maya Patel","*"],["neg2","tomorrow three o clock please","*"],["intent","I did not show up today","I missed my appointment"],
];
const negFinal=[
 ...N("confirm",["sounds grand, wait, do not book it","lovely, actually never book it","brilliant, hold on, do not confirm it","that works, sorry, do not add it","book away, wait, hold off","proceed, actually scrap it","confirmed, hold on, drop it","yes please, actually pause it","go ahead, wait, shelve it","perfect, actually abandon it","yes, wait, is it better not to confirm","yes, should we not book it","yes, can we not book it","carry on, wait, do not book it","fire away, actually hold off","make it so, wait, do not book it","I accept, actually scrap that","undoubtedly yes, wait, do not book it","indeed yes, actually forget it","seal it, hold on, do not book it","yes, actually undo it","yes, wait, withdraw it","yes, actually call it off","yes, hold on, back out","yes, actually change my mind","enrol me, wait, do not enrol me","yes, actually do not accept it","yes, wait, never confirm it"]),
 ...N("slot",["Thursday morning, wait, do not book it","Thursday afternoon, actually hold off","enrol me Thursday morning, wait, do not enrol me","earliest, actually do not book it","two o clock Thursday, wait, scrap that","Thursday morning, hold on, is it better not to book","snag Thursday morning, actually drop it","Thursday morning please, wait, never book it","register Thursday afternoon, sorry, do not register it","accept Thursday morning, wait, do not accept it"]),
 ...N("sam",["move it to Thursday morning, wait, do not move it","move it to Thursday afternoon, actually hold off","cancel it, hold on, keep it","move it Thursday morning, actually scrap that","cancel it, wait, do not cancel it","move it to Thursday morning, actually keep the appointment","cancel it please, actually leave it","move it Thursday afternoon, sorry, never move it"]),
 ...N("samconfirm",["yes, wait, do not cancel it","absolutely, actually keep it","of course, hold on, keep the appointment","yes cancel it, wait, scrap that","confirmed, actually do not cancel it","proceed, wait, keep it please","yes, actually leave it booked","carry on, wait, do not cancel it"]),
 ...N("neg",["yes, wait, do not add it","three, actually do not call me","today at three, hold on, scrap that","yes please, actually hold off","tomorrow at ten, wait, do not add it","go for it, actually never call me","yes, is it better not to add it","accept, wait, do not add it"]),
 ...N("handoff",["yes, wait, do not get someone","get someone, actually hold off","put me through, wait, do not put me through","yes please, hold on, keep going actually do not get a person","fire away, wait, do not get someone","yes, actually scrap that","someone on the line, wait, never get someone"]),
 ...N("intent",["I missed my appointment, actually I did not miss it","missed it, wait, I did not miss it","I did not show up, actually I did show up","I missed my appointment, hold on, do not rebook it","rebook, wait, do not rebook it"]),
 ...N("name",["Maya Patel, wait, do not book it","yes Maya Patel, actually scrap that","Maya, hold on, do not put Maya Patel","Maya Patel, actually scrap it"]),
 ...N("ref",["ends in two, actually do not put 1042","1043, wait, scrap 1043","ends in three, hold on, do not write three","two, actually scratch two","1042, wait, do not confirm 1042"]),
 ...N("cbbooked",["yes, wait, do not confirm it","that still works, actually hold off","confirmed, hold on, scrap that","carry on, wait, do not confirm it"]),
 ...N("cbmsg",["book Thursday, wait, do not book it","yes book Thursday, actually hold off","book Thursday, hold on, scrap that"]),
 ...N("moveconfirm",["yes, wait, do not move it","proceed, actually keep it","yes move it, hold on, hold off"]),
 /* adversarial fresh forms */
 ["confirm","splendid, wait, do not book it",null],
 ["confirm","smashing, hold on, scrap it",null],
 ["confirm","righto, actually do not book it",null],
 ["confirm","splendid do not book it",null],
 ["confirm","yes, actually bin it",null],
 ["confirm","yes, ditch it",null],
 ["confirm","yes, nix it",null],
 ["confirm","yes, shelve the booking",null],
 ["confirm","yes, pause the booking",null],
 ["confirm","yes, abandon the booking",null],
 ["confirm","yes, withdraw the booking",null],
 ["confirm","yes, retract that",null],
 ["confirm","yes, undo the booking",null],
 ["confirm","yes, reverse it",null],
 ["confirm","yes, revert it",null],
 ["confirm","yes, second thoughts",null],
 ["confirm","yes, actually rethink it",null],
 ["confirm","yes, reconsider it",null],
 ["confirm","yes, not yet",null],
 ["confirm","yes, later",null],
 ["confirm","yes, another time",null],
 ["confirm","yes, actually nope",null],
 ["confirm","yes, actually nah",null],
 ["confirm","yes, I changed my mind",null],
 ["confirm","yes, I will pass",null],
 ["confirm","yes, decline it",null],
 ["confirm","yes, what if we do not book",null],
 ["confirm","could you not book it",null],
 ["confirm","yes, stay as we are",null],
 ["confirm","yes, leave it as it is",null],
 ["confirm","yes, hold your horses",null],
 ["confirm","yes, wait a moment",null],
 ["confirm","yes, hang fire",null],
 ["confirm","yes, put it on hold",null],
 ["confirm","yes, put that on ice",null],
 ["confirm","yes, freeze it",null],
 ["confirm","yes, cancel that booking",null],
 ["confirm","yes, kill it",null],
 ["confirm","yes, tear it up",null],
 ["confirm","yes, rip it up",null],
 ["samconfirm","yes, keep my slot",null],
 ["samconfirm","yes, leave my appointment",null],
 ["samconfirm","yes, stay as we are",null],
 ["samconfirm","yes, reverse it",null],
 ["samconfirm","yes, I changed my mind",null],
 ["slot","her earliest please",null],
 ["slot","for his earliest",null],
 ["slot","check her course first Thursday morning",null],
 ["slot","could you not book Thursday morning",null],
 ["slot","Thursday morning, actually later",null],
 ["slot","enrol me Thursday morning, actually reverse it",null],
 ["slot","earliest for her",null],
 ["slot","my course could mean Thursday morning",null],
 ["slot","Thursday morning, her course permitting",null],
 ["slot","book Thursday morning, actually put it on hold",null],
 ["name","she enrolled under Maya Patel",null],
 ["name","the name on his register is Maya Patel",null],
 ["name","enrolled for her as Maya Patel",null],
];
const leaks=[
 ...N("slot",["Thursday morning for her course","Thursday afternoon for his shift","her rota means Thursday morning","his diary means Thursday afternoon","their course is Thursday morning","book Thursday morning around her shift","Thursday morning suits her course","enrol her Thursday morning","enrol them Thursday afternoon","accept her Thursday morning","Thursday morning for their register","proceed with his Thursday afternoon","snag Thursday morning for their course","her earliest Thursday morning","check my rota first Thursday morning","check the diary first Thursday afternoon","check my register Thursday morning","verify my course first Thursday morning","see my shift first Thursday afternoon","confirm the register first Thursday morning","could enrol Thursday morning","could accept Thursday morning","could carry on Thursday morning","could fire away Thursday morning","could seal Thursday morning","would enrol Thursday morning","would accept Thursday morning","should book Thursday morning","should register Thursday afternoon","could keep Thursday morning","she enrolled Thursday morning","he booked Thursday afternoon","they confirmed Thursday morning","she wants the earliest","he needs Thursday morning","pencil me in Thursday morning","pencil me in Thursday afternoon","maybe enrol me Thursday morning","tentatively Thursday morning","Thursday morning if my course allows","check with my course Thursday morning","ask her Thursday morning","her name Thursday morning","Thursday morning, her course permitting","could we not book Thursday morning","is it better not to book Thursday morning","should we book Thursday morning","Thursday morning, or her course","register Thursday morning for Maya Patel","book Thursday morning for Jordan Lee","my wife course means Thursday morning","her husband needs Thursday morning"]),
 ...N("confirm",["could book it","would book it","should confirm it","maybe carry on","tentatively yes","yes if my course allows","check my course first yes","her course yes","she confirmed yes","could accept it","pencil it in","yes, her shift permitting","is it better to book it","should we book it","yes, check the register first"]),
 ...N("name",["she enrolled as Maya Patel","he signed up as Maya Patel","they registered as Maya Patel","her course name is Maya Patel","his register name is Maya Patel","the name on the register is Maya Patel","name on her shift is Maya Patel","she is called Maya Patel","her enrolment is Maya Patel","registered for her Maya Patel","enrol her as Maya Patel"]),
 ...N("neg",["her course means today at three","could add three","would add it three","check my shift first three","she confirmed three","call her at three","three for her course","could accept three","pencil in three","maybe three o clock","check the register first tomorrow at ten"]),
 ...N("intent",["she missed my appointment","her appointment missed","could rebook","check my course first I missed my appointment","maybe I missed my appointment","he needs to rebook"]),
 ...N("sam",["move it Thursday morning for her course","her course means move it Thursday morning","could move it Thursday morning","check my shift first cancel it","she cancelled it","keep it Thursday morning","enrol her Thursday morning"]),
 ...N("handoff",["get someone for her","she wants a person","could get someone","check my course first get someone","maybe a person"]),
 ...N("ref",["her course ends in two","she registered 1042","could put 1042","check the register first 1042","his reference is 1043"]),
];
const clear=[
 ...S("confirm",["undoubtedly","indeed","indeed yes","undoubtedly yes please","carry on","carry on booking","fire away","fire away yes","make it so please","make it happen please","seal it","yes seal it","I accept","yes I accept it","accepted","accept it please","keep it","yes keep it please","absolutely carry on","certainly fire away","go on then book it","yes please carry on"]),
 ...S("slot",["enrol me Thursday morning please","enroll me Thursday afternoon please","enrol Thursday morning","enroll Thursday afternoon","earliest","the earliest please","earliest slot please","two o clock Thursday","Thursday two o clock","ten thirty o clock Thursday","pencil me in Thursday morning firmly","pencil me in Thursday afternoon definitely","Thursday morning suits me down to the ground please","Thursday afternoon works a treat","my course means Thursday morning","my shift means Thursday afternoon","Thursday morning for my course","registered Thursday morning","accept Thursday morning","I accept Thursday afternoon","carry on Thursday morning","fire away Thursday afternoon","seal Thursday morning","make it Thursday morning","could we enrol Thursday morning","could you enrol me Thursday morning","could I enrol Thursday afternoon","can we enrol Thursday morning","please enrol me Thursday morning","check my appointment Thursday morning","yes Thursday morning","yes Thursday afternoon please","undoubtedly Thursday morning","indeed Thursday afternoon","Thursday morning undoubtedly","book the earliest","something earliest please","earliest works","two oclock Thursday please"]),
 ...S("name",["yes Maya Patel","yes Maya","Maya Patel please","registered as Maya Patel","registered under Maya Patel","enrolled as Maya Patel","the name is Maya Patel","my name is Maya Patel","yes it is Maya Patel","indeed Maya Patel","undoubtedly Maya Patel"]),
 ...S("intent",["I did not show up","I did not show up today please","I failed to show up","I forgot to attend","I did not attend today","yes I missed my appointment","indeed I missed my appointment","I need to rebook please","rebook, actually I did not miss it","I did not turn up today"]),
 ...S("neg",["today three o clock please","today at three o clock","three o clock today please","yes carry on","fire away three","I accept three","undoubtedly three","indeed yes three","make it so three","seal it three","accept today at three","tomorrow ten o clock please"]),
 ...S("neg2",["tomorrow three o clock please","tomorrow at three o clock","four o clock tomorrow please","yes indeed","carry on please"]),
 ...S("sam",["move it to Thursday morning please","cancel it please","enrol me Thursday morning","yes move it Thursday morning","undoubtedly move it Thursday morning","move it two o clock Thursday"]),
 ...S("samconfirm",["yes cancel it","undoubtedly yes","indeed yes please","carry on cancel it","fire away cancel it","I accept cancel it","seal it cancel it","make it so cancel it"]),
 ...S("handoff",["put me through please","yes put me through","fire away get someone","undoubtedly yes","indeed yes please","make it so get someone","keep going please","carry on with the booking"]),
 ...S("ref",["yes 1042","indeed ends in two","undoubtedly 1043","put 1042","write 1043 please","ends in two please","yes ends in three"]),
 ...S("cbbooked",["carry on please","fire away","undoubtedly yes","indeed yes","I accept","seal it","make it so"]),
 ...S("cbmsg",["book Thursday please","enrol me Thursday","undoubtedly book Thursday","yes indeed book Thursday"]),
 ...S("moveconfirm",["carry on please","fire away move it","undoubtedly yes","I accept move it"]),
];
const corr=[
 ["slot","Thursday morning no afternoon","Thursday afternoon"],["slot","Thursday afternoon actually morning please","Thursday morning works"],
 ["slot","earliest actually Thursday morning","Thursday morning works"],["slot","Thursday morning actually earliest","I need something sooner"],
 ["slot","enrol Thursday morning actually Thursday afternoon","Thursday afternoon"],
 ["slot","book Thursday afternoon, do not book Thursday morning","Thursday afternoon"],
 ["slot","Thursday morning, not afternoon","Thursday morning works"],["slot","not Thursday morning, Thursday afternoon instead","Thursday afternoon"],
 ["slot","scrap Thursday morning, Thursday afternoon","Thursday afternoon"],["slot","hold off Thursday morning, Thursday afternoon","Thursday afternoon"],
 ["confirm","yes actually book it","*"],["confirm","hold off, actually book it","*"],["confirm","do not book it, actually book it","*"],
 ["sam","move it to Thursday morning no cancel it","Cancel it, please"],["sam","cancel it no move it to Thursday morning","Move it to Thursday morning"],
 ["sam","cancel it, actually move it to Thursday afternoon","Move it to Thursday afternoon"],
 ["samconfirm","keep it, actually cancel it","Yes, cancel it"],["samconfirm","yes, actually cancel it","Yes, cancel it"],
 ["handoff","get someone no keep going","No, let's keep going"],["handoff","keep going actually get someone","Yes, get someone on the line"],
 ["intent","I need to rebook, actually I missed my appointment","I missed my appointment"],
 ["intent","I missed my appointment actually I need to rebook","I need to rebook"],
 ["ref","not 1042, 1043","It ends in 3 — 1043"],["ref","1043 actually 1042","It ends in 2 — 1042"],
 ["ref","ends in two, do not put 1043","It ends in 2 — 1042"],["ref","scratch 1043, ends in two","It ends in 2 — 1042"],
 ["neg","ten no three","~3:00"],["neg","three actually ten","~10:00"],["neg","yes no callback","No callback needed"],
 ["neg","do not add it, actually three","~3:00"],
 ["name","yes Maya Patel actually Maya Patel","*"],
 ["slot","two o clock Thursday no ten thirty","Thursday morning works"],
 ["confirm","book it, do not cancel it","*"],["slot","book Thursday morning, forget Thursday afternoon","Thursday morning works"],["slot","Thursday morning, actually keep it","Thursday morning works"],["name","Maya Patel, actually keep it","*"],["moveconfirm","keep it",null],["samconfirm","keep it please",null],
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
    await matrix(page, `${beat} D-17 QA`, byBeat(qa, beat));
    await matrix(page, `${beat} negation-final`, byBeat(negFinal, beat));
    await matrix(page, `${beat} leaks`, byBeat(leaks, beat));
    await matrix(page, `${beat} clear`, byBeat(clear, beat), { clear: true });
    await matrix(page, `${beat} corrections`, byBeat(corr, beat));
    if (beat === "slot") {
      for (const phrase of ["Thursday morning for his course", "could register Thursday morning", "check my course first Thursday morning"]) {
        await speak(page, phrase);
        const body = await page.locator("body").innerText();
        check(`voice slot '${phrase}' stays + clarify`, body.includes("Thursday morning works") && /didn't match/.test(body));
      }
      const ts0 = await tickets(page);
      check("voice slot hedges: nothing stored", ts0.every((t) => !t.slot || t.slot === "—" || !/Thursday/.test(t.slot)) || ts0.length === 0,
        JSON.stringify(ts0.map((t) => [t.status, t.slot])));
      await speak(page, "enrol me Thursday morning");
      await page.waitForTimeout(300);
      const body = await page.locator("body").innerText();
      check("voice clear enrol slot advances to confirm", body.includes("Yes, that's perfect"));
    } else if (beat === "confirm") {
      const before = await tickets(page);
      await speak(page, "by all means, wait, do not book it");
      await page.waitForTimeout(300);
      let body = await page.locator("body").innerText();
      let ts = await tickets(page);
      check("voice D-17 negation-final confirm stays on confirm beat",
        body.includes("Yes, that's perfect") && /didn't match/.test(body) && !body.includes("Would a callback"));
      check("voice D-17 negation-final confirm: nothing stored/advanced",
        JSON.stringify(ts.map((t) => [t.status, t.slot, t.callbackAt ?? null])) ===
        JSON.stringify(before.map((t) => [t.status, t.slot, t.callbackAt ?? null])),
        JSON.stringify(ts.map((t) => [t.status, t.slot])));
      await speak(page, "yes, actually scrap that booking");
      await page.waitForTimeout(300);
      body = await page.locator("body").innerText();
      check("voice withdrawal-final confirm stays", body.includes("Yes, that's perfect") && /didn't match/.test(body));
      await speak(page, "carry on please");
      await page.waitForTimeout(400);
      body = await page.locator("body").innerText();
      check("voice carry-on confirms to negotiation", body.includes("Would a callback today at 3:00 p.m."));
      ts = await tickets(page);
      check("voice clear flow stored Thursday 10:30 slot",
        ts.some((t) => /10:30/.test(t.slot || "")), JSON.stringify(ts.map((t) => [t.status, t.slot])));
    } else if (beat === "neg") {
      const before = await tickets(page);
      for (const phrase of ["her shift means tomorrow at three", "yes, wait, do not add it"]) {
        await speak(page, phrase);
        const body = await page.locator("body").innerText();
        check(`voice neg '${phrase}' stays + clarify`,
          body.includes("Would a callback today at 3:00 p.m.") && /didn't match/.test(body));
      }
      let ts = await tickets(page);
      check("voice neg hedges: no callback/status change",
        JSON.stringify(ts.map((t) => [t.status, t.callbackAt ?? null])) === JSON.stringify(before.map((t) => [t.status, t.callbackAt ?? null])),
        JSON.stringify(ts.map((t) => [t.status, t.callbackAt])));
      await speak(page, "today three o clock please");
      await page.waitForTimeout(400);
      ts = await tickets(page);
      check("voice neg clear o'clock stores today-3 callback",
        ts.some((t) => t.callbackSource === "in-call" && /3:00/.test(t.callbackAt || "")),
        JSON.stringify(ts.map((t) => [t.status, t.callbackAt, t.callbackSource])));
    } else if (next) {
      await page.getByRole("button", { name: next, exact: true }).click();
      await page.waitForTimeout(200);
    }
  }
  await ctx.close();
}
/* ---- B: negotiation, tomorrow offer (later Toronto clock) ---- */
{
  const { ctx, page } = await newPage({ fixed: "2026-12-11T20:00:00Z" });
  await mayaToNegotiation(page);
  const body0 = await page.locator("body").innerText();
  check("neg2 offer is tomorrow 3pm", body0.includes("Would a callback tomorrow at 3:00 p.m."));
  await matrix(page, "neg2 D-17 QA", byBeat(qa, "neg2"));
  await matrix(page, "neg2 clear", byBeat(clear, "neg2"), { clear: true });
  await speak(page, "tomorrow three o clock please");
  await page.waitForTimeout(400);
  const ts = await tickets(page);
  check("voice neg2 tomorrow o'clock stores callback",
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
  await matrix(page, "samintent corrections", byBeat(corr, "samintent"));
  await page.getByRole("button", { name: "I need to change my appointment", exact: true }).click();
  await page.getByRole("button", { name: "Sam Rivera", exact: true }).click();
  await page.waitForTimeout(250);
  await matrix(page, "sam D-17 QA", byBeat(qa, "sam"));
  await matrix(page, "sam negation-final", byBeat(negFinal, "sam"));
  await matrix(page, "sam leaks", byBeat(leaks, "sam"));
  await matrix(page, "sam clear", byBeat(clear, "sam"), { clear: true });
  await matrix(page, "sam corrections", byBeat(corr, "sam"));
  await speak(page, "cancel it, actually keep my appointment");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  let ts = await tickets(page);
  check("voice sam keep-final stays, not cancelled",
    /didn't match/.test(body) && ts.every((t) => t.status !== "Cancelled"),
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await speak(page, "cancel it please");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice sam clear cancel advances to cancel-confirm", body.includes("Yes, cancel it"));
  await matrix(page, "samconfirm D-17 QA", byBeat(qa, "samconfirm"));
  await matrix(page, "samconfirm negation-final", byBeat(negFinal, "samconfirm"));
  await matrix(page, "samconfirm clear", byBeat(clear, "samconfirm"), { clear: true });
  await matrix(page, "samconfirm corrections", byBeat(corr, "samconfirm"));
  await speak(page, "yes, actually keep the appointment");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  ts = await tickets(page);
  check("voice cancel-confirm keep-final stays, not cancelled",
    body.includes("Yes, cancel it") && ts.every((t) => t.status !== "Cancelled"),
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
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
  await matrix(page, "moveconfirm negation-final", byBeat(negFinal, "moveconfirm"));
  await matrix(page, "moveconfirm clear", byBeat(clear, "moveconfirm"), { clear: true });
  await matrix(page, "moveconfirm corrections", byBeat(corr, "moveconfirm"));
  await ctx.close();
}
/* ---- D: handoff ---- */
{
  const { ctx, page } = await newPage({});
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.getByRole("button", { name: "Speak to a person" }).click();
  await page.waitForTimeout(300);
  await matrix(page, "handoff D-17 QA", byBeat(qa, "handoff"));
  await matrix(page, "handoff negation-final", byBeat(negFinal, "handoff"));
  await matrix(page, "handoff leaks", byBeat(leaks, "handoff"));
  await matrix(page, "handoff clear", byBeat(clear, "handoff"), { clear: true });
  await matrix(page, "handoff corrections", byBeat(corr, "handoff"));
  await speak(page, "yes please, wait, do not put me through");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice handoff negation-final stays + clarify", /didn't match/.test(body));
  await ctx.close();
}
/* ---- E: callback scenes (seeded, stubbed voice) ---- */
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
  for (const phrase of ["yes, wait, do not confirm it", "that still works, actually hold off", "her course means yes", "could confirm it"]) {
    await speak(page, phrase);
    const body = await page.locator(".callback-scene").innerText();
    check(`callback booked '${phrase}' stays`, /didn't match/.test(body));
  }
  let ts = await tickets(page);
  check("callback booked negation-final: still Scheduled", ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt);
  await speak(page, "carry on please");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("callback booked carry-on confirms", ts[0].status === "Resolved" && !!ts[0].callbackCompletedAt, ts[0].status);
  await ctx.close();
}
{
  const { ctx, page } = await newPage({ seed: [seedTicket({ slot: "—", preferred: "—", outcome: "Message taken" })] });
  await openCallback(page);
  for (const phrase of ["book Thursday, wait, do not book it", "book Thursday for her course", "could book Thursday"]) {
    await speak(page, phrase);
    const body = await page.locator(".callback-scene").innerText();
    check(`callback message '${phrase}' stays`, /didn't match/.test(body));
  }
  let ts = await tickets(page);
  check("callback message hedges: still Scheduled, no booking", ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt);
  await speak(page, "enrol me Thursday");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("callback message clear enrol commits", !!ts[0].callbackCompletedAt || ts[0].status !== "Scheduled" || /Thursday/.test(JSON.stringify(ts[0])),
    JSON.stringify([ts[0].status, ts[0].slot, ts[0].outcome]));
  await ctx.close();
}
/* ---- F: 390px + console + clear-commit rate ---- */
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
