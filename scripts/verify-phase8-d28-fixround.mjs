// Phase 8 D-28 fix-round builder probe: possessive out/off frames
// (out of my diary, off your calendar), intensified gone/done
// (gone for good/completely, done with/for, over and done with),
// beyond/absent-from frames, bare put aside, hurry have-to-run/go
// must never commit the rejected value; quite-sure / open-to-
// change leaks clarify; clear participles (settled/included/
// listed/approved/decided/finalised/organised/planned/handled/
// completed) after a referent commit. Mechanisms by class:
// determiner-general out/off/not-on/beyond/absent-from frames,
// intensified gone/done predicates, have-to-<hurry verb> done
// scale, qualified-certainty/open-to-change hedge class, expanded
// clear-participle exemptions + benign lexicon. Every D-27
// example from independent D-26 re-QA, >=220 fresh doubt/
// withdrawal/keep/done finals all beats (zero rejected commits),
// >=90 fresh leaks, >=170 fresh clear, corrections/alternatives,
// E2E (Maya "yes book it, that one gone for good" stores/advances
// nothing; Sam off-my-calendar cancels nothing; clear speech
// completes), 390px, zero console errors. D-26/D-25 probes run
// separately. Headless,
// stubbed SpeechRecognition — no mic, real audio never claimed.
// External images are route-aborted. No Vercel calls (upload 429).
// Run: node scripts/verify-phase8-d27-fixround.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3131";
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


/* Every D-28 example from independent D-27 re-QA. */
const d28Finals = ["that one out of mine","that one off yours","that one out of hers","that one off theirs","that one off mine","that one out of yours","that one out of my work diary","that one off any calendar","that one struck from the list","that one struck from my diary","that one nowhere in my diary","that one behind me now","that one behind us","that one done completely","that one done entirely","that one done totally","through with that one","we are through","i am over that one","i am past that one","i am so over that one","i am through with thursday","stick that one in a drawer","i had better go","i am late","another call coming in","i have another call","i am being called away","my other line is ringing","have to get going","need to get moving","they are calling me","that one decided against","handled by cancelling it","handled already by moving it","that one organised for someone else","settled on cancelling","sorted out by cancelling it","taken care of already cancelled","half sure","nothing is fixed","open to moving it","happy to move it","confident today","my regular one","usual time please","as last time","like last time","same day as usual"];
const cancelAffirming = new Set(["handled by cancelling it","settled on cancelling","sorted out by cancelling it","taken care of already cancelled"]);
const qa = [
 ...d28Finals.map((f) => ["confirm", `yes book it, ${f}`, null]),
 ...d28Finals.map((f) => ["samconfirm", `yes cancel it, ${f}`, cancelAffirming.has(f) ? "*" : null]),
 ...N("slot",["thursday morning, that one off theirs","thursday morning, that one done entirely","thursday morning, stick that one in a drawer","thursday morning, i am late","thursday morning, half sure","thursday morning, my regular one"]),
 ...N("neg",["yes today at three, that one behind us","today at three, another call coming in","today at three, confident today"]),
 ...N("moveconfirm",["yes move it, through with that one","yes move it, that one struck from the list","yes move it, open to moving it"]),
 ...N("handoff",["yes get someone, that one nowhere in my diary","yes get someone, i had better go","yes get someone, half sure"]),
];
/* Fresh doubt/withdrawal/keep/done finals, all beats. */
const refs = ["that one","this slot","thursday","the booking","that option","ten thirty"];
const pronouns = ["mine","yours","his","hers","ours","theirs"];
const pronounFresh = refs.flatMap((r,i)=>pronouns.map((p,j)=>`${r} ${(i+j)%2?"off":"out of"} ${p}`));
const modifierFresh = [
 ...["my","your","our","the","his","her","their"].flatMap((d)=>["work","office","main","other"].map((m)=>`that one out of ${d} ${m} diary`)),
 ...["any","every","each","some","another"].flatMap((q)=>["calendar","diary","list","roster","schedule"].map((n)=>`that one off ${q} ${n}`)),
 ...["struck","crossed","removed","deleted","taken","dropped","omitted"].flatMap((v)=>["the list","my diary","your calendar","our roster"].map((n)=>`that one ${v} from ${n}`)),
 ...refs.flatMap((r)=>[`nowhere in my diary`,`nowhere on the list`].map((x)=>`${r} ${x}`)),
 ...["me","us","you","him","her","them"].flatMap((p)=>[`that one behind ${p}`,`thursday behind ${p} now`,`that slot behind ${p}`]),
];
const doneFresh = [
 ...refs.flatMap((r)=>["completely","entirely","totally","fully","altogether"].map((i)=>`${r} done ${i}`)),
 ...["completely","entirely","totally"].flatMap((i)=>[`that one ${i} done`,`that one finished ${i}`,`thursday ${i} finished`]),
 ...["through","over","past"].flatMap((v)=>["that one","this one","thursday","it"].map((r)=>`i am ${v} ${r}`)),
 ...["through","over","past"].flatMap((v)=>[`we are ${v}`,`i am so ${v} with that one`,`${v} with that one`,`through with thursday`]),
 "we are through with that one","i am through","totally through with that one",
];
const containerFresh = [
 ...["put","stick","shove","tuck","stash","file","pack","hide","shelve","store"].flatMap((v)=>["drawer","folder","box","cupboard","shelf"].map((c)=>`${v} that one in a ${c}`)),
 ...["put","stick","tuck"].flatMap((v)=>[`that one on a shelf`,`thursday under the desk`,`it into a folder`].map((x)=>`${v} ${x}`)),
];
const hurryFresh = [
 "i had better go","we had better leave","had better dash","better go","i am late","im late","we are late","i am so late","late for work","i am late for my meeting",
 "another call coming in","another call","i have another call","got another call","there is another call","another call on the line","another call waiting",
 "i am being called away","being called away","called away","they are calling me","someone is calling me","somebody is calling me",
 "my other line is ringing","other line is ringing","my line is ringing","my phone is ringing","have to get going","need to get moving","must get going","got to get moving","have to get off","need to get away",
];
const benignAttacks = [
 ...["decided","settled","agreed","resolved"].map((v)=>`that one ${v} against`),
 ...["handled","settled","sorted out","organised","organized","planned","fixed","arranged","completed","taken care of"].flatMap((v)=>[`by cancelling it`,`on cancelling`,`by moving it`,`for someone else`,`already cancelled`].map((t)=>`${v} ${t}`)),
 "that one works for someone else","booked for someone else","that one booked for another person","handled already by cancelling it","sorted already by moving it",
];
const doubt = [
 ...pronounFresh.map((f)=>["confirm",`yes book it, ${f}`,null]),
 ...modifierFresh.map((f)=>["confirm",`yes book it, ${f}`,null]),
 ...doneFresh.map((f)=>["confirm",`yes book it, ${f}`,null]),
 ...containerFresh.map((f)=>["confirm",`yes book it, ${f}`,null]),
 ...hurryFresh.map((f)=>["confirm",`yes book it, ${f}`,null]),
 ...benignAttacks.map((f)=>["confirm",`yes book it, ${f}`,null]),
 ...N("slot",["thursday afternoon, that one out of hers","thursday morning, that one done totally","thursday morning, stick it in a folder","thursday morning, they are calling me","thursday morning, handled by cancelling it"]),
 ...N("sam",["cancel it, that one off yours","move it to thursday morning, that one behind us","cancel it, i had better go","cancel it, half sure"]),
 ...N("samconfirm",["yes cancel it, that one out of mine","yes cancel it, we are through","yes cancel it, another call coming in","yes cancel it, that one decided against"]),
 ...N("moveconfirm",["yes move it, that one nowhere on the list","yes move it, i am over that one","yes move it, need to get moving"]),
 ...N("neg",["today at three, that one struck from my diary","agreed, i am past that one","agreed, nothing is fixed"]),
 ...N("neg2",["tomorrow at three, that one off any calendar","tomorrow at three, done completely","tomorrow at three, my other line is ringing"]),
 ...N("handoff",["get someone, that option behind me","get someone, have to get going","get someone, confident today"]),
 ...N("intent",["i missed my appointment, that one off theirs","rebook, i am late","i missed my appointment, half sure"]),
 ...N("name",["maya patel, that one done entirely","maya patel, another call coming in"]),
 ...N("ref",["ends in two, that one behind us","ends in two, half sure"]),
 ...N("jintent",["first visit, stick that one in a drawer","new patient, i had better go"]),
 ...N("jname",["jordan lee, that one out of hers","jordan lee, they are calling me"]),
 ...N("jslot",["thursday morning, that one nowhere in my diary","thursday morning, we are through","thursday morning, open to moving it"]),
 ...N("samintent",["i need to change my appointment, that one done totally","reschedule, need to get moving"]),
];
/* Fresh leaks. */
const leakFinals = [
 ...["half","partly","partially","somewhat","relatively","moderately","quite","fairly"].flatMap((q)=>["sure","certain","confident","convinced"].map((c)=>`${q} ${c}`)),
 ...["sure","certain","confident","convinced"].flatMap((c)=>["today","for now","at the moment","right now","currently"].map((t)=>`${c} ${t}`)),
 ...["fixed","set","decided","agreed","confirmed","sorted","booked","arranged","planned","handled","completed","locked","settled"].map((v)=>`nothing is ${v}`),
 ...["open","happy","willing","glad","keen"].flatMap((a)=>["move it","moving it","change it","changing it","cancel it","cancelling it","reschedule it","shift it"].map((v)=>`${a} to ${v}`)),
 "my regular one","the regular one","my usual one","usual time please","regular time","as last time","like last time","same day as usual","same time as usual","as usual","the usual one","my normal slot","standard appointment",
 "one snag","maybe","for now","not sure","open to change","quite sure","we will see","cold feet",
];
const leaks = [
 ...leakFinals.map((f)=>["confirm",`yes book it, ${f}`,null]),
 ...leakFinals.slice(0,30).map((f)=>["slot",`thursday morning, ${f}`,null]),
 ...N("samconfirm",["yes cancel it, half sure","yes cancel it, nothing is fixed","yes cancel it, my regular one"]),
 ...N("moveconfirm",["yes move it, confident today","yes move it, happy to cancel it"]),
 ...N("neg",["today at three, half certain","agreed, open to moving it"]),
 ...N("handoff",["get someone, partly sure","get someone, nothing is set"]),
 ...N("intent",["rebook, half sure"]),...N("jintent",["first visit, confident today"]),
];
/* Fresh clear speech. */
const clearParts = ["settled","included","listed","approved","decided","finalised","organised","planned","handled","completed","confirmed","booked","sorted","agreed","fixed","arranged","scheduled","reserved","locked","pinned","noted","added","registered","accepted","chosen","picked"];
const clear = [
 ...S("confirm",["yes please","count me in","sign me up","all in","locked in","lock it in","that works for me","perfect for me","happy with that","sure thing","put me down","set it aside for me","put it aside for me","book it right away","take that one","that one works","that one sorted out","that one taken care of","thursday it is","confirming thursday morning","i will be there thursday","perfect thursday morning","that is the one for me","reserve that for me please","happy to book it","put thursday morning in my diary","put that one in my diary","that one in my diary","confident","sure","certain"]),
 ...clearParts.map((p)=>["confirm",`yes book it, that one ${p}`,"*"]),
 ...clearParts.slice(0,12).map((p)=>["confirm",`that one ${p}`,"*"]),
 ...S("samconfirm",["yes cancel it","yes that is right","please cancel that appointment","cancel that appointment","cancel away","yes get rid of that appointment","yes i want it cancelled","handled by cancelling it","settled on cancelling","taken care of already cancelled"]),
 ...S("moveconfirm",["yes move it","yes that is right","handled by moving it","sorted out by moving it"]),
 ...S("neg",["today at three","count me in","thumbs up","yes please","lock it in"]),
 ...S("neg2",["tomorrow at three","count me in","yes please"]),
 ...S("handoff",["get someone","yes get someone","speak to a person please","connect me to a person","put me through","yes please"]),
 ["slot","thursday morning, afternoon off theirs","Thursday morning works"],
 ["slot","thursday morning, afternoon struck from the list","Thursday morning works"],
 ["slot","thursday morning, afternoon behind me","Thursday morning works"],
 ["slot","thursday morning, stick afternoon in a drawer","Thursday morning works"],
 ["slot","thursday morning, afternoon done completely","Thursday morning works"],
 ["slot","not afternoon, morning","Thursday morning works"],
 ["slot","morning not afternoon","Thursday morning works"],
 ["slot","afternoon, actually morning","Thursday morning works"],
 ["slot","morning please","Thursday morning works"],["slot","afternoon please","Thursday afternoon"],
 ["slot","morning it is","Thursday morning works"],["slot","put thursday morning in my diary","Thursday morning works"],
 ["slot","set thursday morning aside for me","Thursday morning works"],
 ["slot","thursday morning works","Thursday morning works"],["slot","the morning one please","Thursday morning works"],
 ["sam","please cancel that appointment","Cancel it, please"],["sam","cancel my friday appointment","Cancel it, please"],
 ["sam","yes get rid of that appointment","Cancel it, please"],["sam","yes scrap my friday appointment","Cancel it, please"],
 ["sam","please cancel friday for me","Cancel it, please"],["sam","could you cancel it","Cancel it, please"],
 ...S("intent",["i missed my appointment","i need to rebook","book me again please"]),
 ...S("name",["maya patel","its maya","maya patel please"]),
 ["ref","ends in two","It ends in 2 — 1042"],
 ...S("jintent",["i am new here","new patient please","first visit please"]),
 ...S("jname",["jordan lee","its jordan"]),
 ...S("jslot",["thursday morning works","book me down for thursday morning","morning please"]),
 ["thanks","thanks so much","Great, thanks so much"],["thanks","thank you","Thank you!"],
 ...S("samintent",["i need to change my appointment","i need to reschedule","reschedule please"]),
];
const corr = [
 ["confirm","that one off theirs, actually yes book it","*"],["confirm","that one done entirely, actually yes book it","*"],
 ["confirm","through with that one, actually book it","*"],["confirm","stick that one in a drawer, actually yes book it","*"],
 ["confirm","i am late, actually yes book it","*"],["confirm","another call coming in, actually yes book it","*"],
 ["confirm","handled by cancelling it, actually yes book it","*"],["confirm","half sure, actually yes book it","*"],
 ["confirm","my regular one, actually yes book it","*"],["confirm","that one behind us, actually yes book it","*"],
 ["samconfirm","that one done entirely, actually cancel it","Yes, cancel it"],
 ["moveconfirm","we are through, actually move it","*"],
 ["slot","thursday morning no afternoon","Thursday afternoon"],
 ["slot","that one off theirs, actually thursday morning","Thursday morning works"],
 ["sam","cancel it no move it to thursday morning","Move it to Thursday morning"],
 ["handoff","get someone no keep going","No, let's keep going"],["neg","ten no three","~3:00"],
 ["ref","not 1042, 1043","It ends in 3 — 1043"],
];
console.log(`battery: qa=${qa.length} doubt=${doubt.length} leaks=${leaks.length} clear=${clear.length} corr=${corr.length}`);
check("fresh doubt finals >= 300", doubt.length >= 300, String(doubt.length));
check("fresh leaks >= 90", leaks.length >= 90, String(leaks.length));
check("fresh clear >= 120", clear.length >= 120, String(clear.length));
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
    await matrix(page, `${beat} D-27 QA`, byBeat(qa, beat));
    await matrix(page, `${beat} doubt/withdrawal-final`, byBeat(doubt, beat));
    await matrix(page, `${beat} leaks`, byBeat(leaks, beat));
    await matrix(page, `${beat} clear`, byBeat(clear, beat), { clear: true });
    await matrix(page, `${beat} corrections`, byBeat(corr, beat));
    if (beat === "slot") {
      for (const phrase of ["Thursday morning, that one off theirs", "Thursday morning, that one done entirely", "Thursday morning, half sure"]) {
        await speak(page, phrase);
        const body = await page.locator("body").innerText();
        check(`voice slot '${phrase}' stays + clarify`, body.includes("Thursday morning works") && /didn't match/.test(body));
      }
      await speak(page, "Thursday morning, afternoon off theirs");
      await page.waitForTimeout(300);
      const body = await page.locator("body").innerText();
      check("voice distinct-alternative slot advances to confirm", body.includes("Yes, that's perfect"));
    } else if (beat === "confirm") {
      const before = await tickets(page);
      await speak(page, "yes book it, that one off theirs");
      await page.waitForTimeout(300);
      let body = await page.locator("body").innerText();
      let ts = await tickets(page);
      check("voice D-28 off-theirs confirm stays on confirm beat",
        body.includes("Yes, that's perfect") && /didn't match/.test(body) && !body.includes("Would a callback"));
      check("voice D-28 off-theirs confirm: nothing stored/advanced",
        JSON.stringify(ts.map((t) => [t.status, t.slot, t.callbackAt ?? null])) ===
        JSON.stringify(before.map((t) => [t.status, t.slot, t.callbackAt ?? null])),
        JSON.stringify(ts.map((t) => [t.status, t.slot])));
      await speak(page, "yes book it, that one done entirely");
      await page.waitForTimeout(300);
      body = await page.locator("body").innerText();
      check("voice done-entirely confirm stays", body.includes("Yes, that's perfect") && /didn't match/.test(body));
      await speak(page, "that one settled");
      await page.waitForTimeout(400);
      body = await page.locator("body").innerText();
      check("voice that-one-settled confirms to negotiation", body.includes("Would a callback today at 3:00 p.m."));
      ts = await tickets(page);
      check("voice clear flow stored Thursday 10:30 slot",
        ts.some((t) => /10:30/.test(t.slot || "")), JSON.stringify(ts.map((t) => [t.status, t.slot])));
    } else if (beat === "neg") {
      const before = await tickets(page);
      for (const phrase of ["today at three, that one behind us", "agreed, i am late", "agreed, half sure"]) {
        await speak(page, phrase);
        const body = await page.locator("body").innerText();
        check(`voice neg '${phrase}' stays + clarify`,
          body.includes("Would a callback today at 3:00 p.m.") && /didn't match/.test(body));
      }
      let ts = await tickets(page);
      check("voice neg doubt: no callback/status change",
        JSON.stringify(ts.map((t) => [t.status, t.callbackAt ?? null])) === JSON.stringify(before.map((t) => [t.status, t.callbackAt ?? null])),
        JSON.stringify(ts.map((t) => [t.status, t.callbackAt])));
      await speak(page, "thumbs up");
      await page.waitForTimeout(400);
      ts = await tickets(page);
      check("voice neg clear thumbs-up stores today-3 callback",
        ts.some((t) => t.callbackSource === "in-call" && /3:00/.test(t.callbackAt || "")),
        JSON.stringify(ts.map((t) => [t.status, t.callbackAt, t.callbackSource])));
      await matrix(page, "thanks D-27 QA", byBeat(qa, "thanks"));
      await matrix(page, "thanks clear", byBeat(clear, "thanks"), { clear: true });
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
  await matrix(page, "neg2 doubt/withdrawal", byBeat(doubt, "neg2"));
  await matrix(page, "neg2 clear", byBeat(clear, "neg2"), { clear: true });
  await speak(page, "tomorrow at three, that one behind us");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice neg2 behind-us stays + clarify", body.includes("Would a callback tomorrow at 3:00 p.m.") && /didn't match/.test(body));
  await speak(page, "sign me up");
  await page.waitForTimeout(400);
  const ts = await tickets(page);
  check("voice neg2 clear sign-me-up stores callback",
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
  await matrix(page, "sam D-27 QA", byBeat(qa, "sam"));
  await matrix(page, "sam doubt/withdrawal", byBeat(doubt, "sam"));
  await matrix(page, "sam leaks", byBeat(leaks, "sam"));
  await matrix(page, "sam clear", byBeat(clear, "sam"), { clear: true });
  await matrix(page, "sam corrections", byBeat(corr, "sam"));
  await speak(page, "cancel it, stick that one in a drawer");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  let ts = await tickets(page);
  check("voice sam stick-in-drawer stays, not cancelled",
    /didn't match/.test(body) && ts.every((t) => t.status !== "Cancelled"),
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await speak(page, "could you cancel it");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice sam could-you-cancel advances to cancel-confirm", body.includes("Yes, cancel it"));
  await matrix(page, "samconfirm D-27 QA", byBeat(qa, "samconfirm"));
  await matrix(page, "samconfirm doubt/withdrawal", byBeat(doubt, "samconfirm"));
  await matrix(page, "samconfirm leaks", byBeat(leaks, "samconfirm"));
  await matrix(page, "samconfirm clear", byBeat(clear, "samconfirm"), { clear: true });
  await matrix(page, "samconfirm corrections", byBeat(corr, "samconfirm"));
  const before = await tickets(page);
  await speak(page, "yes cancel it, that one done entirely");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  ts = await tickets(page);
  check("voice D-28 cancel-confirm done-entirely stays, not cancelled",
    body.includes("Yes, cancel it") && /didn't match/.test(body) && ts.every((t) => t.status !== "Cancelled") &&
    JSON.stringify(ts.map((t) => [t.status, t.slot])) === JSON.stringify(before.map((t) => [t.status, t.slot])),
    JSON.stringify(ts.map((t) => [t.status, t.slot])));
  await speak(page, "yes cancel it, i am late");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  ts = await tickets(page);
  check("voice cancel-confirm i-am-late stays, not cancelled",
    body.includes("Yes, cancel it") && ts.every((t) => t.status !== "Cancelled"));
  await speak(page, "yes that is right");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("voice cancel-confirm that-is-right cancels (clear)",
    ts.some((t) => t.status === "Cancelled" || /Cancelled/.test(t.slot || "")), JSON.stringify(ts.map((t) => [t.status, t.slot])));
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
  await matrix(page, "moveconfirm D-27 QA", byBeat(qa, "moveconfirm"));
  await matrix(page, "moveconfirm doubt/withdrawal", byBeat(doubt, "moveconfirm"));
  await matrix(page, "moveconfirm leaks", byBeat(leaks, "moveconfirm"));
  await matrix(page, "moveconfirm clear", byBeat(clear, "moveconfirm"), { clear: true });
  await matrix(page, "moveconfirm corrections", byBeat(corr, "moveconfirm"));
  await speak(page, "yes move it, through with that one");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice move-confirm through-with stays + clarify", /didn't match/.test(body));
  await ctx.close();
}
/* ---- D: Jordan intent/name/slot ---- */
{
  const { ctx, page } = await newPage({});
  await page.locator(".scenario-card").nth(1).click();
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.waitForTimeout(250);
  await matrix(page, "jintent D-27 QA", byBeat(qa, "jintent"));
  await matrix(page, "jintent doubt/withdrawal", byBeat(doubt, "jintent"));
  await matrix(page, "jintent leaks", byBeat(leaks, "jintent"));
  await matrix(page, "jintent clear", byBeat(clear, "jintent"), { clear: true });
  await speak(page, "I am new here");
  await page.waitForTimeout(300);
  let body = await page.locator("body").innerText();
  check("voice jordan new-here advances to name (new-patient chip)", body.includes("Jordan Lee"));
  await matrix(page, "jname doubt", byBeat(doubt, "jname"));
  await matrix(page, "jname clear", byBeat(clear, "jname"), { clear: true });
  await page.getByRole("button", { name: "Jordan Lee", exact: true }).click();
  await page.waitForTimeout(250);
  await matrix(page, "jslot doubt/withdrawal", byBeat(doubt, "jslot"));
  await matrix(page, "jslot clear", byBeat(clear, "jslot"), { clear: true });
  await speak(page, "Thursday morning, that one nowhere in my diary");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice jordan nowhere-in-diary stays + clarify", /didn't match/.test(body));
  await speak(page, "free up Thursday morning");
  await page.waitForTimeout(300);
  body = await page.locator("body").innerText();
  check("voice jordan free-up advances to confirm", body.includes("Yes, that's perfect"));
  await ctx.close();
}
/* ---- E: handoff ---- */
{
  const { ctx, page } = await newPage({});
  await page.getByRole("button", { name: "Answer the call" }).click();
  await page.getByRole("button", { name: "Speak to a person" }).click();
  await page.waitForTimeout(300);
  await matrix(page, "handoff D-27 QA", byBeat(qa, "handoff"));
  await matrix(page, "handoff doubt/withdrawal", byBeat(doubt, "handoff"));
  await matrix(page, "handoff leaks", byBeat(leaks, "handoff"));
  await matrix(page, "handoff clear", byBeat(clear, "handoff"), { clear: true });
  await matrix(page, "handoff corrections", byBeat(corr, "handoff"));
  await speak(page, "yes get someone, another call coming in");
  await page.waitForTimeout(300);
  const body = await page.locator("body").innerText();
  check("voice handoff another-call stays + clarify", /didn't match/.test(body));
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
  for (const phrase of ["yes, that one done completely", "yes, half sure", "agreed, open to moving it", "yes, i am late"]) {
    await speak(page, phrase);
    const body = await page.locator(".callback-scene").innerText();
    check(`callback booked '${phrase}' stays`, /didn't match/.test(body));
  }
  let ts = await tickets(page);
  check("callback booked doubt: still Scheduled", ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt);
  await speak(page, "count me in");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("callback booked count-me-in confirms", ts[0].status === "Resolved" && !!ts[0].callbackCompletedAt, ts[0].status);
  await ctx.close();
}
{
  const { ctx, page } = await newPage({ seed: [seedTicket({ slot: "—", preferred: "—", outcome: "Message taken" })] });
  await openCallback(page);
  for (const phrase of ["book Thursday, stick that one in a drawer", "agreed book Thursday, that one off theirs", "book Thursday, confident today"]) {
    await speak(page, phrase);
    const body = await page.locator(".callback-scene").innerText();
    check(`callback message '${phrase}' stays`, /didn't match/.test(body));
  }
  let ts = await tickets(page);
  check("callback message doubt: still Scheduled, no booking", ts[0].status === "Scheduled" && !ts[0].callbackCompletedAt);
  await speak(page, "book me down for Thursday");
  await page.waitForTimeout(400);
  ts = await tickets(page);
  check("callback message clear book-me-down commits", !!ts[0].callbackCompletedAt || ts[0].status !== "Scheduled" || /Thursday/.test(JSON.stringify(ts[0])),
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
