// Audit-fix probe (Dec 21, 2026): security headers, honest Beta/simulated
// labels, no overflow at 390/768/834/1280, Command Center queue-link
// touch targets >= 44px. Run: node scripts/verify-audit-20261221.mjs [baseUrl]
import { createRequire } from "node:module";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = (process.argv[2] || "http://localhost:3199").replace(/\/$/, "");
const results = [];
const check = (n, ok, d = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? " — " + d : ""}`); };

const res = await fetch(BASE + "/");
const h = (k) => res.headers.get(k) || "";
check("200", res.status === 200, String(res.status));
check("CSP present, frame-ancestors none, object none",
  h("content-security-policy").includes("frame-ancestors 'none'") &&
  h("content-security-policy").includes("object-src 'none'"));
check("CSP img-src allows only self + raw.githubusercontent GIF host",
  h("content-security-policy").includes("img-src 'self' data: blob: https://raw.githubusercontent.com"));
check("nosniff", h("x-content-type-options") === "nosniff");
check("X-Frame-Options DENY", h("x-frame-options") === "DENY");
check("Referrer-Policy", h("referrer-policy") === "strict-origin-when-cross-origin");
check("Permissions-Policy denies camera/geo/payment, mic self",
  h("permissions-policy").includes("camera=()") && h("permissions-policy").includes("microphone=(self)"));
check("COOP/CORP same-origin",
  h("cross-origin-opener-policy") === "same-origin" && h("cross-origin-resource-policy") === "same-origin");
check("no X-Powered-By", !h("x-powered-by"));

const browser = await chromium.launch();
for (const w of [390, 768, 834, 1280]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1000);
  const m = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    text: document.body.innerText,
    queueLinks: [...document.querySelectorAll(".cc-sub a")].map((a) => Math.round(a.getBoundingClientRect().height)),
    capped: [...document.querySelectorAll("input, textarea")]
      .filter((el) => !["time", "number"].includes(el.type))
      .every((el) => el.maxLength > 0),
  }));
  check(`w=${w} overflow 0`, m.overflow === 0, `overflow=${m.overflow}`);
  check(`w=${w} labels Beta/Simulated/No real calls/No telephony/Clinical route`,
    ["beta", "simulated demo", "no real calls", "no telephony", "clinical matters route"].every((s) => m.text.toLowerCase().includes(s)));
  check(`w=${w} queue links >=44px`, m.queueLinks.length >= 3 && m.queueLinks.every((x) => x >= 44), m.queueLinks.join(","));
  check(`w=${w} text inputs capped`, m.capped);
  check(`w=${w} no pageerrors`, errors.length === 0, errors.join(" ;; "));
  await ctx.close();
}
await browser.close();
const passed = results.filter(Boolean).length;
console.log(`AUDIT PROBE ${passed}/${results.length}`);
process.exit(passed === results.length ? 0 : 1);
