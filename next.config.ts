import type { NextConfig } from "next";

/* Audit fix (Dec 21, 2026): production served no security headers beyond
   Vercel's HSTS. PIP is a static, simulated demo — no API routes, no auth,
   no server-side bodies (so no CSRF surface); state is localStorage only.
   CSP notes: Next's static bootstrap needs inline script/style, so
   'unsafe-inline' stays for those two directives only. The two concept
   GIFs are served from the repo's raw GitHub URLs (deploy upload cap —
   see app/page.tsx), so img-src allows that one host; local posters are
   the fallback. Microphone stays same-origin for the simulated voice
   demo; camera/geolocation/payment are denied outright. */
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://raw.githubusercontent.com",
  "media-src 'self' blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value:
      "camera=(), geolocation=(), payment=(), usb=(), microphone=(self)",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
