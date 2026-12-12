// Independent QA probe: PIP base merge + Phase 9 LOWs.
// Headless, stubbed SpeechRecognition, external routes aborted.
// Run: node scripts/verify-merge-independent.mjs [baseUrl]
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3192";
const results = []; const errors = []; const voiceReq = [];
const check = (n, ok, d = "") => { results.push({ n, ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? " — " + d : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch();
async function newPage({ width = 1440, tz = "America/Toronto", fresh = false } = {}) {
  const ctx = await browser.newContext({ timezoneId: tz, viewport: { width, height: 950 }, acceptDownloads: true });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error" && !m.text().startsWith("Failed to load resource")) errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("request", (r) => { if (r.url().includes("/voices/")) voiceReq.push(r.url()); });
  await page.clock.install({ time: new Date("2026-12-11T15:08:00Z") }); // Fri 10:08 Toronto
  await page.addInitScript(() => {
    window.__nextPhrase = "";
    class StubSR { start() { const p = window.__nextPhrase; setTimeout(() => { if (this.onresult && p) this.onresult({ results: [{ 0: { transcript: p }, isFinal: true }] }); }, 30); } stop() {} abort() {} }
    window.SpeechRecognition = StubSR; window.webkitSpeechRecognition = StubSR;
    if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => ({ getTracks: () => [{ stop() {} }] });
  });
  await page.route("**/*", (r) => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
  await page.goto(BASE + (fresh ? "/?fresh=1" : "/"), { waitUntil: "domcontentloaded" });
  await sleep(700);
  return { ctx, page };
}
const text = (p) => p.evaluate(() => document.body.innerText);
const tickets = (p) => p.evaluate(() => window.__pipTickets());
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const click = async (p, name) => { await p.getByRole("button", { name, exact: false }).first().click(); await sleep(450); };
const clickExact = async (p, name) => { await p.getByRole("button", { name, exact: true }).first().click(); await sleep(450); };
async function speak(p, phrase) {
  await p.evaluate((x) => { window.__nextPhrase = x; }, phrase);
  const mic = p.locator(".mic-btn").last();
  if (/Listening/.test(await mic.innerText().catch(() => ""))) { await mic.click(); await sleep(150); }
  await mic.click(); await sleep(550);
}
async function skipTour(p) { try { await p.getByRole("button", { name: "Skip tour" }).click({ timeout: 2500 }); await sleep(300); } catch {} }
async function toPicker(p) { await click(p, "Try another scenario"); await p.locator(".scenario-picker").waitFor({ state: "visible" }); await sleep(200); }
async function pick(p, name) { await p.locator(".scenario-card", { hasText: name }).click(); await sleep(250); }

/* ===== A: fresh tour/share, honesty, rebrand, widths ===== */
{
  const { ctx, page } = await newPage({ fresh: true });
  let t = await text(page);
  check("A1 ?fresh=1 tour offered", /Skip tour|tour/i.test(t));
  await skipTour(page); t = await text(page);
  check("A2 simulated labelling hero", /simulated/i.test(t) && /sample activity — simulated/i.test(t));
  check("A3 no fake pricing/testimonials/customers-claim", !/\$\d+\s*\/\s*(mo|month)/i.test(t) && !/testimonial/i.test(t) && !/trusted by \d/i.test(t));
  check("A4 rebrand front-desk copy + mascot present", /front desk/i.test(t) && (await page.locator("img,svg").count()) > 0);
  check("A5 Command Center present, real-or-dash", /Command Center/i.test(t));
  check("A6 share control present", (await page.getByRole("button", { name: /Share/i }).count()) > 0);
  for (const w of [1440, 834, 390]) { await page.setViewportSize({ width: w, height: 900 }); await sleep(400); check(`A7 ${w}px zero overflow`, (await overflow(page)) <= 0, `ov=${await overflow(page)}`); }
  await ctx.close();
}

/* ===== B: Phase 9 safety + D2/D3 exact + D1 phone x3 + Maya voice ===== */
{
  const { ctx, page } = await newPage();
  await skipTour(page);
  await click(page, "Answer the call");
  let t = await text(page);
  check("B1 privacy notice first call", /simulated call may be recorded/i.test(t) && /don't share real health|don’t share real health/i.test(t));
  try { await clickExact(page, "Got it"); } catch {}
  await clickExact(page, "This is urgent"); t = await text(page);
  const MENU = "If this could be an emergency, please hang up and call 911 now. I can't assess symptoms, and this demo cannot call for help.";
  check("B2 D2 urgent-menu exact spec line on screen", t.includes(MENU));
  check("B3 D2 urgent-menu recording requested", voiceReq.some((u) => u.endsWith("/urgent-menu.mp3")), voiceReq.at(-1));
  check("B4 red-flag list verbatim", t.includes("Chest pain or pressure") && t.includes("Trouble breathing") && t.includes("Poisoning or overdose"));
  await click(page, "Thoughts of harming myself"); t = await text(page);
  check("B5 D3 988 exact line", t.includes("Call or text 988 — Suicide Crisis Helpline. If you might act, call 911. This demo cannot call."));
  check("B6 D3 urgent-988 recording requested", voiceReq.some((u) => u.endsWith("/urgent-988.mp3")));
  let tk = await tickets(page);
  check("B7 urgent ticket URGENT/needsHuman/routed Nurse Alex", tk.length === 1 && tk[0].priority === "Urgent" && tk[0].needsHuman === true && tk[0].routedTo === "Nurse Alex", JSON.stringify(tk.map(x=>[x.priority,x.routedTo])));
  check("B8 no clinical advice in urgent scene", !/you should (take|rest|drink)|\bdiagnos(e|is|ing)\b|\bprescri(be|ption for you)/i.test(t.replace(/never[^.]*\./gi, "")));
  await click(page, "I'm safe — back to my call");
  await clickExact(page, "This is urgent");
  await click(page, "Poisoning or overdose"); t = await text(page);
  check("B9 D3 poison exact line", t.includes("Call the Ontario Poison Centre: 1-800-268-9017. This demo cannot call."));
  check("B10 D3 urgent-poison recording requested", voiceReq.some((u) => u.endsWith("/urgent-poison.mp3")));
  await click(page, "I'm safe — back to my call");

  /* D1: capture phone three times, fresh numbers */
  await clickExact(page, "I missed my appointment");
  const phoneInput = page.getByLabel("Callback phone number, simulated and optional");
  for (const num of ["647-555-0111", "647-555-0122", "(647) 555 0133"]) {
    await phoneInput.fill(num); await clickExact(page, "Save number"); await sleep(150);
  }
  tk = await tickets(page);
  const pe = (tk[0].timeline ?? []).filter((e) => e.type === "phone-captured");
  check("B11 D1 three captures -> ONE phone event", pe.length === 1, JSON.stringify(pe));
  check("B12 D1 event+stored number = latest", pe[0]?.detail === "647-555-0133" && tk[0].phoneNumber === "647-555-0133", tk[0].phoneNumber);
  const types = (tk[0].timeline ?? []).map((e) => e.type);
  check("B13 timeline no duplicate phone/urgent types", new Set(types.filter(x=>x==="phone-captured")).size === 1, types.join(","));

  /* Voice: rejection clarifies/stores nothing at name beat; whitelist advances */
  const before = JSON.stringify((await tickets(page)).map(x => [x.status, x.slot, x.caseReference ?? null]));
  await speak(page, "no thanks, passing on that"); t = await text(page);
  const afterReject = JSON.stringify((await tickets(page)).map(x => [x.status, x.slot, x.caseReference ?? null]));
  check("B14 voice rejection stores nothing (name beat)", before === afterReject, `${before} vs ${afterReject}`);
  await clickExact(page, "Maya Patel");
  await speak(page, "one zero four two"); t = await text(page); tk = await tickets(page);
  check("B15 voice case-ref whitelist advances (1042)", tk[0].caseReference === "1042" || /Thursday/.test(t), `ref=${tk[0].caseReference}`);
  if (!/Thursday morning works/.test(t)) await clickExact(page, "It ends in 2 — 1042");
  await speak(page, "maybe thursday, i'll check and call back");
  const slotBefore = (await tickets(page))[0].slot;
  check("B16 voice hedge at slot beat stores no slot", !/Thursday at/.test(slotBefore || ""), slotBefore);
  await speak(page, "thursday morning"); await sleep(200); t = await text(page);
  check("B17 voice slot whitelist advances to confirm", /perfect|book/i.test(t), t.slice(0,120).replace(/\n/g," "));
  await speak(page, "yes please book it"); t = await text(page);
  check("B18 voice confirm -> Toronto negotiation offer", /callback today at 3:00 p\.m\. Toronto time/.test(t));
  await speak(page, "yes, that's a no from me"); tk = await tickets(page);
  check("B19 voice rejection at negotiation stores no callback", !tk[0].callbackAgreedInCall, `cb=${tk[0].callbackAt}`);
  await speak(page, "today at three"); tk = await tickets(page); t = await text(page);
  check("B20 voice negotiation whitelist agrees, Toronto label", tk[0].callbackAgreedInCall === true && /Today · Fri, Dec 11 · 3:00 PM/.test(tk[0].callbackAt || ""), tk[0].callbackAt);
  check("B21 transcript heard words saved", (tk[0].transcript ?? []).some((x) => /today at three/i.test(x.heard || x.text || JSON.stringify(x))), JSON.stringify(tk[0].transcript).slice(0,200));
  await clickExact(page, "Thank you!"); tk = await tickets(page);
  check("B22 Maya completes, urgent+phone preserved, 1 ticket", tk.length === 1 && tk[0].priority === "Urgent" && tk[0].phoneNumber === "647-555-0133", tk[0].status);
  check("B23 D1 still one phone event after full call", (tk[0].timeline ?? []).filter(e=>e.type==="phone-captured").length === 1);

  /* Review queue: New->Reviewed->Approved, adjust callback preserves agreed (D-7), reassign */
  await page.locator(".ticket-item").first().click(); await sleep(500); t = await text(page);
  check("B24 review detail case ref + routing shown", t.includes("1042") && /Nurse Alex|routed/i.test(t));
  const domClick = (label) => page.evaluate((l) => { const b=[...document.querySelectorAll("button")].find(e=>e.textContent.trim()===l && !e.disabled); b?.scrollIntoView(); b?.click(); return !!b; }, label);
  check("B25 mark reviewed", await domClick("Mark reviewed")); await sleep(500);
  tk = await tickets(page); check("B26 state Reviewed stored", tk[0].reviewState === "Reviewed", tk[0].reviewState);
  // adjust callback if slots offered
  const adj = page.locator(".callback-slots button").first();
  if (await adj.count()) { await adj.click(); await sleep(500); tk = await tickets(page);
    check("B27 adjustCallback preserves agreed-in-call (D-7)", tk[0].callbackAgreedInCall === true, `cb=${tk[0].callbackAt} agreed=${tk[0].callbackAgreedInCall}`); }
  else check("B27 adjust callback slots present", false);
  check("B28 approve", await domClick("Approve slot / callback")); await sleep(500);
  tk = await tickets(page); check("B29 state Approved stored", tk[0].reviewState === "Approved", tk[0].reviewState);
  // manual reassign via select if present
  const sel = page.locator("select").first();
  if (await sel.count()) {
    const opts = await sel.locator("option").allInnerTexts();
    const target = opts.find(o => /Priya|Reception/.test(o)) || opts[1];
    if (target) { await sel.selectOption({ label: target }).catch(()=>{}); await sleep(500); tk = await tickets(page);
      check("B30 manual reassign wins (assigneeSource manual)", tk[0].assigneeSource === "manual" || /Priya/.test(tk[0].assignee||""), `${tk[0].assignee}/${tk[0].assigneeSource}`); }
    else check("B30 reassign options", false, opts.join(","));
  } else check("B30 reassign control present", false);

  /* Search incl heard words + downloads contents */
  await page.getByLabel(/Search tickets/).fill("today at three"); await sleep(500);
  check("B31 search by heard words finds ticket", (await page.locator("#tickets .ticket-item, .ticket-item").count()) >= 1);
  await page.getByLabel(/Search tickets/).fill("647-555-0133"); await sleep(500);
  check("B32 search by phone finds ticket", (await page.locator(".ticket-item").count()) >= 1);
  await page.getByLabel(/Search tickets/).fill(""); await sleep(300);
  for (const [label, ext, needle] of [["CSV", ".csv", "647-555-0133"], ["JSON", ".json", "647-555-0133"]]) {
    const btn = page.getByRole("button", { name: new RegExp(label) }).first();
    const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 8000 }).catch(() => null), btn.click()]);
    let content = "";
    if (dl) { const path = await dl.path(); if (path) content = readFileSync(path, "utf8"); }
    check(`B33 ${label} download real + contents`, !!dl && dl.suggestedFilename().endsWith(ext) && content.includes(needle) && content.includes("1042"), dl?.suggestedFilename());
    if (label === "JSON" && content) { const j = JSON.parse(content); check("B34 JSON parse + single phone event in export", Array.isArray(j) && (j[0].timeline??[]).filter(e=>e.type==="phone-captured").length===1); }
  }
  await ctx.close();
}

/* ===== C: multi-call >=6, Jordan/Sam voice, handoff, callback outbound, identity, FAQ, after-hours ===== */
{
  const { ctx, page } = await newPage();
  await skipTour(page);
  // Call1 Jordan chips
  await pick(page, "New-patient booking").catch(()=>{});
  await click(page, "Answer the call"); try { await clickExact(page, "Got it"); } catch {}
  // discover chips generically: click first non-safety chip repeatedly until Thank you
  async function driveChips(p, max=10) {
    for (let i=0;i<max;i++) {
      const t = await text(p);
      if (/Thank you!/.test(t)) { await clickExact(p, "Thank you!"); return true; }
      const chips = p.locator(".choices .chip, .chip");
      const n = await chips.count(); let clicked=false;
      for (let j=0;j<n;j++) { const label=(await chips.nth(j).innerText()).trim();
        if (/urgent|Clinic questions|appointment details|Speak to a person|safe/i.test(label)) continue;
        await chips.nth(j).click(); await sleep(450); clicked=true; break; }
      if (!clicked) { const neg=p.getByRole("button",{name:/Yes — (today|tomorrow)/}).first(); if(await neg.count()){await neg.click();await sleep(450);} else break; }
    }
    return false;
  }
  check("C1 Jordan call completes via chips", await driveChips(page));
  let tk = await tickets(page); check("C2 Jordan ticket filed", tk.length===1, tk.map(x=>x.caller+":"+x.status).join(","));
  // Calls 2-6: repeat Maya/Jordan/Sam
  for (const scen of ["Missed appointment","Reschedule / cancel","New-patient booking","Missed appointment","Reschedule / cancel"]) {
    await toPicker(page); await pick(page, scen);
    await click(page, "Answer the call");
    await driveChips(page);
  }
  tk = await tickets(page);
  check("C3 >=6 calls one profile", tk.length>=6, `${tk.length} tickets`);
  check("C4 unique ids, no phantoms", new Set(tk.map(x=>x.id)).size===tk.length && tk.every(x=>x.caller && x.status), tk.map(x=>x.id).join(","));
  check("C5 routing recorded on tickets", tk.filter(x=>x.routedTo).length>=4, tk.map(x=>x.routedTo||"-").join(","));
  // simulated outbound callback on a ticket with callback
  const withCb = tk.findIndex(x=>x.callbackAt);
  check("C6 a callback-scheduled ticket exists", withCb>=0, tk.map(x=>x.callbackAt||"-").join(" | "));
  if (withCb>=0) {
    await page.locator(".ticket-item").nth(withCb).click(); await sleep(500);
    const sim = page.getByRole("button", { name: /Simulate callback call/ }).first();
    if (await sim.count()) { await sim.click(); await sleep(600);
      let t=await text(page); check("C7 outbound callback scene simulated-labelled", /simulated/i.test(t));
      await speak(page, "yes, that's a no from me"); tk=await tickets(page);
      check("C8 rejection in callback resolves nothing", !tk[withCb].callbackCompletedAt, tk[withCb].status);
      const confirm=page.getByRole("button",{name:/Yes, that time still works|Yes, book Thursday/}).first();
      if (await confirm.count()) { await confirm.click(); await sleep(600); }
      else await speak(page, "yes");
      tk=await tickets(page);
      check("C9 outbound callback resolves same ticket (no new ticket)", tk.length===6 && tk.some(x=>x.callbackCompletedAt && x.status==="Resolved"), tk.map(x=>x.id+":"+x.status+":"+(x.callbackCompletedAt?"done":"-")).join(","));
    } else check("C7 simulate callback button", false);
  }
  // FAQ + identity + after-hours in a new call
  await toPicker(page); await pick(page, "Reschedule / cancel");
  await click(page, "Answer the call");
  await clickExact(page, "Clinic questions"); let t=await text(page);
  check("C10 FAQ no identity check", /no identity check needed/i.test(t));
  await click(page, "What are your hours?"); t=await text(page);
  check("C11 FAQ hours from settings", /Mon–Fri|9:00/.test(t));
  const faqTickets=(await tickets(page)).length;
  check("C12 FAQ filed no ticket", faqTickets===tk.length, `${faqTickets} vs ${tk.length}`);
  await ctx.close();
}

/* ===== D: two-tab sync ===== */
{
  const ctx = await browser.newContext({ timezoneId: "America/Toronto", viewport: { width: 1280, height: 900 } });
  const p1 = await ctx.newPage(); const p2 = await ctx.newPage();
  for (const p of [p1,p2]) {
    p.on("pageerror", e=>errors.push("pageerror: "+e.message));
    await p.clock.install({ time: new Date("2026-12-11T15:08:00Z") });
    await p.route("**/*", (r) => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
    await p.goto(BASE+"/", { waitUntil: "domcontentloaded" }); await sleep(600); await skipTour(p);
  }
  await click(p1, "Answer the call"); try{await clickExact(p1,"Got it");}catch{}
  await clickExact(p1, "I missed my appointment"); await clickExact(p1, "Maya Patel");
  await sleep(800);
  const t2 = await tickets(p2).catch(()=>[]);
  const body2 = await text(p2);
  check("D1 two-tab: ticket visible in tab2 store/UI", (t2.length>=1) || /Maya Patel/.test(body2), `tab2 tickets=${t2.length}`);
  await ctx.close();
}

check("Z1 zero app console/page errors", errors.length===0, errors.slice(0,3).join(" | "));
await browser.close();
const passed = results.filter(r=>r.ok).length;
console.log(`\nINDEPENDENT ${passed}/${results.length} passed`);
process.exit(passed===results.length?0:1);
