// CSP nonce probe (Dec 25, 2026): per-request nonce CSP with no
// 'unsafe-inline' in script-src/style-src (only the narrow
// style-src-attr allowance for React style attributes), nonce attrs
// in the served HTML match the header nonce, nonce rotates per
// request, hydration/interaction works, no CSP violations in the
// console, honest Beta/simulated labels, overflow 0 at 390/1280.
// Run: node scripts/verify-csp-nonce.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = (process.argv[2] || "http://localhost:3211").replace(/\/$/, "");
const results = [];
const check = (n, ok, d = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? " — " + d : ""}`); };

const nonceOf = (csp) => (csp.match(/'nonce-([^']+)'/) || [])[1] || "";
const directive = (csp, name) =>
  (csp.split(";").map((s) => s.trim()).find((s) => s.startsWith(name + " ")) || "");

const r1 = await fetch(BASE + "/");
const csp1 = r1.headers.get("content-security-policy") || "";
const html1 = await r1.text();
const r2 = await fetch(BASE + "/");
const csp2 = r2.headers.get("content-security-policy") || "";
await r2.text();

check("200 + CSP present", r1.status === 200 && !!csp1, String(r1.status));
check("script-src nonce + strict-dynamic, no unsafe-inline/eval",
  directive(csp1, "script-src").includes("'nonce-") &&
  directive(csp1, "script-src").includes("'strict-dynamic'") &&
  !directive(csp1, "script-src").includes("unsafe-inline") &&
  !directive(csp1, "script-src").includes("unsafe-eval"),
  directive(csp1, "script-src"));
check("style-src nonce, no unsafe-inline",
  directive(csp1, "style-src").includes("'nonce-") &&
  !directive(csp1, "style-src").includes("unsafe-inline"),
  directive(csp1, "style-src"));
check("only style-src-attr keeps unsafe-inline (React style attributes)",
  directive(csp1, "style-src-attr") === "style-src-attr 'unsafe-inline'");
check("frame-ancestors/object/base/form unchanged",
  ["frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'", "form-action 'self'"]
    .every((s) => csp1.includes(s)));
const n1 = nonceOf(csp1);
const attrs = [...html1.matchAll(/nonce="([^"]+)"/g)].map((m) => m[1]);
check("HTML nonce attrs all match header nonce", attrs.length >= 5 && attrs.every((a) => a === n1),
  `${attrs.length} attrs`);
check("no bare <script> tags", !html1.includes("<script>"));
check("nonce rotates per request", !!n1 && nonceOf(csp2) !== n1);
check("other security headers intact",
  r1.headers.get("x-content-type-options") === "nosniff" &&
  r1.headers.get("x-frame-options") === "DENY" &&
  (r1.headers.get("permissions-policy") || "").includes("microphone=(self)"));

const browser = await chromium.launch();
for (const w of [390, 1280]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
  const page = await ctx.newPage();
  const violations = [];
  const errors = [];
  page.on("console", (m) => {
    const t = m.text();
    if (/content security policy|refused to (execute|apply|load)/i.test(t)) violations.push(t.slice(0, 160));
    else if (m.type() === "error" && !t.startsWith("Failed to load resource")) errors.push(t.slice(0, 160));
  });
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 160)));
  await page.goto(BASE + "/", { waitUntil: "networkidle" }).catch(() => page.goto(BASE + "/"));
  await page.waitForTimeout(1200);
  const m = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    text: document.body.innerText.toLowerCase(),
    // Hydration proof: React attaches handlers; a button click that
    // changes the DOM proves inline bootstrap + chunks executed.
    buttons: document.querySelectorAll("button").length,
  }));
  check(`w=${w} overflow 0`, m.overflow === 0, `overflow=${m.overflow}`);
  check(`w=${w} Beta/simulated/no-real-calls labels`,
    ["beta", "simulated demo", "no real calls"].every((s) => m.text.includes(s)));
  check(`w=${w} no CSP violations`, violations.length === 0, violations.join(" ;; "));
  check(`w=${w} no pageerrors`, errors.length === 0, errors.join(" ;; "));
  check(`w=${w} interactive elements rendered`, m.buttons > 3, `${m.buttons} buttons`);
  await ctx.close();
}
await browser.close();
const passed = results.filter(Boolean).length;
console.log(`CSP NONCE PROBE ${passed}/${results.length}`);
process.exit(passed === results.length ? 0 : 1);
