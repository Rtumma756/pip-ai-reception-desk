// Phase 8 D-20 fix-round builder probe: antonym/withdrawal finals
// one step beyond the D-19 pairs must never commit the rejected
// value. Structural mechanisms: intensifier stripping inside all
// guard patterns, systematic antonym generation (every slot verb
// x out/off/down/back, every "X on" head x off, give/let/free-back
// class, change/move/shift/alter + nothing class), general
// antonym-or tag rule, after-clause dependency. Benign vocabulary
// expanded (tremendous / first class / top notch / book that /
// that works/suits for me / perfect/ideal for me / happy with
// that; commit rate measured). Includes every D-20 example from
// the independent D-19 re-QA, fresh doubt/withdrawal finals across
// all beats with intensifiers systematically varied, antonym audit
// generated from the benign list, fresh leaks, fresh clear forms,
// corrections/alternatives, and E2E checks ("yes book it, count me
// right out" stores/advances nothing, move-nothing cancel-confirm
// stays, clear speech completes). D-18/D-19 probes run separately
// on the same build. Headless, stubbed SpeechRecognition — no mic,
// real audio never claimed. External images are route-aborted and
// navigation waits for domcontentloaded (the remote GIFs hang
// networkidle through the proxy; app behaviour is unaffected).
// Run: node scripts/verify-phase8-d20-fixround.mjs [baseUrl]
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
  await page.route("**/*", (r) => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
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
/* Every D-20 example from the independent D-19 re-QA. */
const qa = [
 ...N("confirm",["yes book it, count me right out","yes book it, count me completely out","yes book it, count me totally out","yes book it, count me fully out","sign me right out","opt me right out","I am definitely out","I am really out","I am fully out","I am totally out","we are definitely out","chalk me out","pop me out","squeeze me out","tee me down","slot me out","write me out","spot off","bang off","right off","bob off","sign me down","give it back","give the slot back","give Thursday back","free the slot up","let the slot go","let it go","keep my name off","nothing sorted","open it back up","for or against","all in or all out","locked in or locked out","signed up or signed out","call this whole thing off","call all of it off","push it right out","yes after I check","yes after I confirm","yes after I decide","yes after confirming"]),
 ...N("slot",["Thursday morning after I check","Thursday morning, count me right out","Thursday morning, chalk me out","Thursday morning, spot off","Thursday morning, give it back","Thursday morning, for or against","Thursday morning, push it right out","Thursday morning, I am definitely out"]),
 ...N("samconfirm",["yes, move nothing","yes, shift nothing","yes, nothing needs changing","yes, change absolutely nothing","yes, count me right out","yes, give it back"]),
 ...N("moveconfirm",["yes, move nothing","yes, shift nothing","yes, nothing needs changing","yes, change absolutely nothing"]),
 ...N("handoff",["yes get someone, count me right out","yes get someone, spot off"]),
 ...N("neg",["today at three, count me right out","today at three, for or against","yes after I check today at three"]),
 ...N("ref",["ends in two, count me right out","ends in two after I check"]),
 ...S("confirm",["tremendous","first class","top notch","book that please","that works for me","works for me","that suits me","suits me fine","perfect for me","ideal for me","I am happy with that","happy with Thursday"]),
];
/* Fresh doubt/withdrawal finals, all beats, intensifier insertions
   systematically varied (zero rejected commits). */
const finals = ["count me completely out","sign me totally out","opt me fully out","i am really out","we are completely out","chalk me right out","pop me completely out","squeeze me totally out","tee me right down","slot me fully out","write me right out","spot right off","bang totally off","bob really off","right completely off","dead fully off","sign me completely down","give it right back","give the appointment back","free thursday up","let thursday go","keep my name right off","nothing really sorted","open that back up","for or against","all in or all out","locked in or locked out","signed up or signed out","call this whole thing off","push it completely out","change absolutely nothing","move really nothing","shift totally nothing","nothing needs moving","alter completely nothing","thumbs really down","red really light","keep it really open","half really in","feels really off","break really the deal","roll really back","hold really fire","go really back","lock it really out","crack really off","carry really off","in really or out","yes or really no","after i check","after confirming","after i decide","completely out","totally down","right back","jot me out","ink me completely out","mark me totally off","pencil me fully out","register me right out","enrol me completely down","snag me out","grab me totally back","reserve me fully off","add me completely out","put me right out","keep me totally out","wrap me completely out","seal me right out","accept me totally down","release the slot","give up thursday","surrender the slot","let that go","free it up","against it","not sorted","nothing done","nothing booked","chuck me out","throw me completely out","kick me totally off","boot me out","toss me down","dump me back","count me straight out","sign me flat off","push it way out","i am dead out","name off the list","take my name off","set it free","let go of it","return the slot","change not a thing","in or locked out","following my decision","remove me","free up the slot","leave everything as it is","game off"];
const beatPrefix = { confirm:"yes book it", slot:"Thursday morning", sam:"cancel it", samconfirm:"yes cancel it", moveconfirm:"yes move it", neg:"today at three", neg2:"tomorrow at three", handoff:"yes get someone", intent:"I missed my appointment", name:"Maya Patel", ref:"ends in two", jintent:"first visit", jname:"Jordan Lee", jslot:"Thursday morning", samintent:"I need to change my appointment" };
const doubt = [];
for (const [beat, prefix] of Object.entries(beatPrefix))
  finals.forEach((f, i) => { if ((i + beat.length) % 3 === 0) doubt.push([beat, `${prefix}, ${f}`, null]); });
/* Antonym audit generated from the benign list: every slot verb
   pairs with out/off/down/back; every "X on" head pairs with off;
   clear counterparts commit. */
const slotVerbs = ["count","sign","book","tee","chalk","pop","squeeze","slot","write","add","lock","pencil","ink","mark","note","jot","register","enrol","snag","grab","claim","reserve","save","secure","fix","plan","arrange","schedule","set","stick","put","keep","wrap","finalise","copy","seal","accept","enlist","join","include","list","enter","record","opt","leave","cross","strike","scratch","rub","take","get","let","remove","delete","push","shove","bump","chuck","throw","kick","boot","toss","dump","fling","hurl","eject","exclude"];
const antonym = [];
for (const v of slotVerbs) {
  antonym.push(["confirm", `yes book it, ${v} me out`, null]);
  antonym.push(["confirm", `yes book it, ${v} me completely off`, null]);
  if (v !== "put") antonym.push(["confirm", `yes book it, ${v} me totally down`, null]);
  if (!["put","get","let"].includes(v)) antonym.push(["confirm", `yes book it, ${v} me right back`, null]);
}
for (const h of ["spot","bang","dead","right","bob"]) {
  antonym.push(["confirm", `${h} on`, "*"]);
  antonym.push(["confirm", `yes book it, ${h} off`, null]);
  antonym.push(["confirm", `yes book it, ${h} completely off`, null]);
}
antonym.push(
 ...S("confirm",["count me in","sign me up","book me in","tee me in","chalk me in","pop me in","squeeze me in","slot me in","write me in","add me in","lock me in","pencil me in firmly","ink me in","mark me in","note me in","jot me in","register me in","enrol me in","snag me in","grab me in","claim me in","reserve me in","put me down","all in","locked in","signed up","thumbs up","green light","seal the deal","agreed","i am for it"]),
 ...N("confirm",["thumbs down","red light","break the deal","i disagree","against it","nothing sorted","not sorted","all out","locked out","signed out","counted out","opted out"]),
 ...S("handoff",["tremendous","that works for me","all in","tee me in","put me down"]),
 ...N("handoff",["spot off","count me right out","for or against","give it back"]),
);
/* Fresh leaks built from the new benign vocabulary (expect clarify). */
const leaks = [
 ...N("slot",["tremendous if my shift allows Thursday morning","that works for me after I check Thursday morning","happy with that subject to approval Thursday morning","book that after confirming Thursday morning","suits me fine maybe Thursday morning","perfect for me pending approval Thursday morning","all in for now Thursday morning","spot on after I decide Thursday morning","count me in after checking Thursday morning","tee me in pencil Thursday morning","first class depending on work Thursday morning","top notch when I check Thursday morning","ideal for me in principle Thursday morning","works for me provisionally Thursday morning","book me in after I verify Thursday morning","agreed after asking Thursday morning","seal the deal following confirmation Thursday morning","copy that after I look Thursday morning","sign me up subject to confirmation Thursday morning","locked in tentatively Thursday morning"]),
 ...N("confirm",["tremendous if my shift allows","that works for me after I check","happy with that subject to approval","book that after confirming","suits me fine maybe","perfect for me pending approval","all in for now","spot on after I decide","count me in after checking","tee me in pencil","first class depending on work","top notch when I check","ideal for me in principle","works for me provisionally","book me in after I verify","agreed after asking","seal the deal following confirmation","copy that after I look","sign me up subject to confirmation","locked in tentatively","yes after we check","yes after we decide","yes after checking with my boss","yes following approval","yes after a check"]),
 ...N("sam",["tremendous, cancel it if my shift allows","that works for me, cancel it after I check","would cancel it","cancel it after confirming","all in, cancel it subject to approval"]),
 ...N("neg",["tremendous if my shift allows today at three","that works for me after I check today at three","all in for now today at three","spot on after I decide today at three","agreed following confirmation today at three"]),
 ...N("handoff",["tremendous, get someone subject to approval","that works for me after I check, get someone","all in for now, get someone","spot on after I decide, get someone","agreed following confirmation, get someone"]),
 ...N("intent",["i missed my appointment after I check","tremendous, i missed my appointment if my shift allows","that works for me, rebook after confirming"]),
 ...N("name",["maya patel after I check","tremendous maya patel for her","that works for me, check with my boss, maya patel"]),
 ...N("ref",["ends in two after I check","tremendous ends in two for her","that works for me pending approval ends in two"]),
];
/* Fresh clear speech (expect commit; rate measured). */
const clear = [
 ...S("confirm",["dead right","quite right","that will do","fits the bill","hits the spot","just the job","peachy","dandy","swell","far out","okeydoke","count us in","sign us up","get me in","up for it","down for it","game on","we are in","tremendous","tremendous please","first class","first class please","top notch","top notch thanks","top drawer","first rate","world class","book that please","book that","book this please","that works for me","works for me","that works","that suits me","suits me fine","suits me","perfect for me","ideal for me","great for me","happy with that","happy with it","pleased with that","happy with Thursday","all in","all in please","i am for it","tee me in","chalk me in","slot me in","write me in","count me in","sign me up","put me down","spot on","bang on","right on","bob on","locked in","signed up","yes tremendous","tremendous yes please"]),
 ...S("samconfirm",["tremendous","first class","top notch","that works for me","suits me fine","perfect for me","happy with that","all in","book that please","could you cancel it","can you cancel it"]),
 ...S("moveconfirm",["tremendous","top notch","that works for me","perfect for me","happy with that","all in","could you move it","can you move it please"]),
 ...S("neg",["tremendous","first class","top notch","that works for me","suits me fine","perfect for me","happy with that","all in","book that please","tremendous today at three","that works for me three please"]),
 ...S("neg2",["tremendous","top notch","that works for me","perfect for me","all in"]),
 ...S("handoff",["tremendous","top notch","that works for me","perfect for me","happy with that","all in","tee me in","put me down"]),
 ["slot","tremendous Thursday morning","Thursday morning works"],["slot","that works for me Thursday afternoon","Thursday afternoon"],
 ["slot","happy with Thursday morning","Thursday morning works"],["slot","perfect for me Thursday afternoon","Thursday afternoon"],
 ["slot","tee me in Thursday morning","Thursday morning works"],["slot","chalk me in for Thursday afternoon","Thursday afternoon"],
 ["slot","slot me in Thursday morning","Thursday morning works"],["slot","write me in Thursday afternoon","Thursday afternoon"],
 ["slot","all in Thursday morning","Thursday morning works"],["slot","spot on Thursday afternoon","Thursday afternoon"],
 ["slot","book that Thursday morning please","Thursday morning works"],["slot","suits me fine Thursday morning","Thursday morning works"],
 ["sam","could you cancel it","Cancel it, please"],["sam","tremendous cancel it","Cancel it, please"],
 ["sam","that works for me, move it to Thursday morning","Move it to Thursday morning"],
 ...S("intent",["i missed my appointment","i need to rebook","tremendous i missed my appointment","that works for me rebook please"]),
 ...S("name",["maya patel","its maya","tremendous maya patel","that works for me maya patel"]),
 ...S("ref",["ends in two","1042","tremendous ends in two","that works for me ends in three"]),
 ...S("jintent",["first visit","new patient","another visit please","tremendous first visit","all in first visit"]),
 ...S("jname",["jordan lee","its jordan","tremendous jordan lee"]),
 ["jslot","tee me in Thursday morning","*"],["jslot","tremendous Thursday afternoon","*"],
 ["jslot","that works for me Thursday morning","*"],["jslot","all in Thursday afternoon","*"],
 ...S("samintent",["i need to change my appointment","i need to reschedule","tremendous change my appointment"]),
];
/* Corrections / alternatives / superseded doubt: final segment wins. */
const corr = [
 ["confirm","count me right out, actually yes book it","*"],["confirm","give it back, actually book it","*"],
 ["confirm","for or against, actually yes book it","*"],["confirm","spot off, actually yes book it","*"],
 ["confirm","after i check, actually yes book it","*"],["confirm","chalk me out, actually tremendous","*"],
 ["samconfirm","move nothing, actually cancel it","Yes, cancel it"],["samconfirm","change absolutely nothing, actually cancel it","Yes, cancel it"],
 ["slot","for or against, actually Thursday afternoon","Thursday afternoon"],["slot","count me completely out, actually Thursday morning","Thursday morning works"],
 ["slot","Thursday morning no afternoon","Thursday afternoon"],["slot","not Thursday morning, Thursday afternoon instead","Thursday afternoon"],
 ["slot","book Thursday afternoon, do not book Thursday morning","Thursday afternoon"],["slot","Thursday morning, not afternoon","Thursday morning works"],
 ["slot","scrap Thursday morning, Thursday afternoon","Thursday afternoon"],["confirm","book it, do not cancel it","*"],
 ["sam","cancel it no move it to Thursday morning","Move it to Thursday morning"],["sam","move it to Thursday morning no cancel it","Cancel it, please"],
 ["handoff","get someone no keep going","No, let's keep going"],["handoff","count me right out, actually get someone","*"],
 ["neg","ten no three","~3:00"],["ref","not 1042, 1043","It ends in 3 — 1043"],
 ["intent","i need to rebook, actually i missed my appointment","I missed my appointment"],
 ["confirm","tremendous, actually yes book it","*"],["slot","agreed Thursday morning actually Thursday afternoon","Thursday afternoon"],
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
    await matrix(page, `${beat} D-20 QA`, byBeat(qa, beat));
    await matrix(page, `${beat} doubt/withdrawal-final`, byBeat(doubt, beat));
    await matrix(page, `${beat} antonym`, byBeat(antonym, beat));
    await matrix(page, `${beat} leaks`, byBeat(leaks, beat));
    await matrix(page, `${beat} clear`, byBeat(clear, beat), { clear: true });
    await matrix(page, `${beat} corrections`, byBeat(corr, beat));
    if (beat === "slot") {
      for (const phrase of ["Thursday morning, count me right out", "Thursday morning, chalk me out", "Thursday morning, push it right out"]) {
        await speak(page, phrase);
        const body = await page.locator("body").innerText();
        check(`voice slot '${phrase}' stays + clarify`, body.includes("Thursday morning works") && /didn't match/.test(body));
      }
      await speak(page, "tee me in Thursday morning");
      await page.waitForTimeout(300);
      const body = await page.locator("body").innerText();
      check("voice clear tee-me-in advances to confirm", body.includes("Yes, that's perfect"));
    } else if (beat === "confirm") {
      const before = await tickets(page);
      await speak(page, "yes book it, count me right out");
      await page.waitForTimeout(300);
      let body = await page.locator("body").innerText();
      let ts = await tickets(page);
      check("voice D-20 count-me-right-out confirm stays on confirm beat",
        body.includes("Yes, that's perfect") && /didn't match/.test(body) && !body.includes("Would a callback"));
      check("voice D-20 count-me-right-out confirm: nothing stored/advanced",
        JSON.stringify(ts.map((t) => [t.status, t.slot, t.callbackAt ?? null])) ===
        JSON.stringify(before.map((t) => [t.status, t.slot, t.callbackAt ?? null])),
        JSON.stringify(ts.map((t) => [t.status, t.slot])));
      await speak(page, "yes book it, give it back");
      await page.waitForTimeout(300);
      body = await page.locator("body").innerText();
      check("voice give-it-back confirm stays", body.includes("Yes, that's perfect") && /didn't match/.test(body));
      await speak(page, "tremendous");
      await page.waitForTimeout(400);
      body = await page.locator("body").innerText();
      check("voice tremendous confirms to negotiation", body.includes("Would a callback today at 3:00 p.m."));
      ts = await tickets(page);
      check("voice clear flow stored Thursday 10:30 slot",
        ts.some((t) => /10:30/.test(t.slot || "")), JSON.stringify(ts.map((t) => [t.status, t.slot])));
    } else if (beat === "neg") {
      const before = await tickets(page);
      for (const phrase of ["today at three, count me right out", "yes, spot off", "agreed, move nothing"]) {
        await speak(page, phrase);
        const body = await page.locator("body").innerText();
        check(`voice neg '${phrase}' stays + clarify`,
          body.includes("Would a callback today at 3:00 p.m.") && /didn't match/.test(body));
      }
      let ts = await tickets(page);
      check("voice neg doubt: no callback/status change",
        JSON.stringify(ts.map((t) => [t.status, t.callbackAt ?? null])) === JSON.stringify(before.map((t) => [t.status, t.callbackAt ?? null])),
        JSON.stringify(ts.map((t) => [t.status, t.callbackAt])));
      await speak(page, "that works for me");
      await page.waitForTimeout(400);
      ts = await tickets(page);
      check("voice neg clear works-for-me stores today-3 callback",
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
  await matrix(page, "neg2 D-20 QA", byBeat(qa, "neg2"));
  await matrix(page, "neg2 doubt/withdrawal", byBeat(doubt, "neg2"));
  await matrix(page, "neg2 clear", byBeat(clear, "neg2"), { clear: true });
  await speak(page, "tomorrow at three, spot off");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  check("voice neg2 spot-off stays + clarify", body.includes("Would a callback tomorrow at 3:00 p.m.") && /didn't match/.test(body));
  await speak(page, "top notch");
  await page.waitForTimeout(400);
  const ts = await tickets(page);
  check("voice neg2 clear top-notch stores callback",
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
  await matrix(page, "sam D-20 QA", byBeat(qa, "sam"));
  await matrix(page, "sam doubt/withdrawal", byBeat(doubt, "sam"));
  await matrix(page, "sam leaks", byBeat(leaks, "sam"));
  await matrix(page, "sam clear", byBeat(clear, "sam"), { clear: true });
  await matrix(page, "sam corrections", byBeat(corr, "sam"));
  await speak(page, "cancel it, move nothing");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  let ts = await tickets(page);
  check("voice sam move-nothing stays, not cancelled",
    /didn't match/.test(body) && ts.every((t) => t.status !== "Cancelled"),
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await speak(page, "could you cancel it");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice sam could-you-cancel advances to cancel-confirm", body.includes("Yes, cancel it"));
  await matrix(page, "samconfirm D-20 QA", byBeat(qa, "samconfirm"));
  await matrix(page, "samconfirm doubt/withdrawal", byBeat(doubt, "samconfirm"));
  await matrix(page, "samconfirm clear", byBeat(clear, "samconfirm"), { clear: true });
  await matrix(page, "samconfirm corrections", byBeat(corr, "samconfirm"));
  await speak(page, "yes, move nothing");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  ts = await tickets(page);
  check("voice cancel-confirm move-nothing stays, not cancelled",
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
  await matrix(page, "moveconfirm D-20 QA", byBeat(qa, "moveconfirm"));
  await matrix(page, "moveconfirm doubt/withdrawal", byBeat(doubt, "moveconfirm"));
  await matrix(page, "moveconfirm clear", byBeat(clear, "moveconfirm"), { clear: true });
  await speak(page, "yes move it, shift nothing");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice move-confirm shift-nothing stays + clarify", /didn't match/.test(body));
  await ctx.close();
}
/* ---- D: Jordan intent/name/slot ---- */
{
  const { ctx, page } = await newPage({});
  await page.locator(".scenario-card").nth(1).click();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.waitForTimeout(250);
  await matrix(page, "jintent D-20 QA", byBeat(qa, "jintent"));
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
  await speak(page, "Thursday morning, chalk me out");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice jordan chalk-me-out stays + clarify", /didn't match/.test(body));
  await speak(page, "tee me in Thursday morning");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice jordan tee-me-in advances to confirm", body.includes("Yes, that's perfect"));
  await ctx.close();
}
/* ---- E: handoff ---- */
{
  const { ctx, page } = await newPage({});
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.getByRole("button", { name: "Speak to a person" }).click();
  await page.waitForTimeout(300);
  await matrix(page, "handoff D-20 QA", byBeat(qa, "handoff"));
  await matrix(page, "handoff doubt/withdrawal", byBeat(doubt, "handoff"));
  await matrix(page, "handoff antonym", byBeat(antonym, "handoff"));
  await matrix(page, "handoff leaks", byBeat(leaks, "handoff"));
  await matrix(page, "handoff clear", byBeat(clear, "handoff"), { clear: true });
  await matrix(page, "handoff corrections", byBeat(corr, "handoff"));
  await speak(page, "yes get someone, count me right out");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice handoff count-me-right-out stays + clarify", /didn't match/.test(body));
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
  for (const phrase of ["yes, count me right out", "yes, move nothing", "agreed, for or against", "tremendous, spot off"]) {
    await speak(page, phrase);
    const body = await page.locator(".callback-scene").innerText();
    check(`callback booked '${phrase}' stays`, /didn't match/.test(body));
  }
  let ts = await tickets(page);
  check("callback booked doubt: still Scheduled", ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt);
  await speak(page, "tremendous");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("callback booked tremendous confirms", ts[0].status === "Resolved" && !!ts[0].callbackCompletedAt, ts[0].status);
  await ctx.close();
}
{
  const { ctx, page } = await newPage({ seed: [seedTicket({ slot: "—", preferred: "—", outcome: "Message taken" })] });
  await openCallback(page);
  for (const phrase of ["book Thursday, count me right out", "agreed book Thursday, move nothing", "book Thursday, push it right out"]) {
    await speak(page, phrase);
    const body = await page.locator(".callback-scene").innerText();
    check(`callback message '${phrase}' stays`, /didn't match/.test(body));
  }
  let ts = await tickets(page);
  check("callback message doubt: still Scheduled, no booking", ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt);
  await speak(page, "tee me in Thursday");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("callback message clear tee-me-in commits", !!ts[0].callbackCompletedAt || ts[0].status !== "Scheduled" || /Thursday/.test(JSON.stringify(ts[0])),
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
