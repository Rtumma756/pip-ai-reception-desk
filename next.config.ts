import type { NextConfig } from "next";

/* Audit fix (Dec 21, 2026): production served no security headers beyond
   Vercel's HSTS. PIP is a static, simulated demo — no API routes, no auth,
   no server-side bodies (so no CSRF surface); state is localStorage only.
   Microphone stays same-origin for the simulated voice demo;
   camera/geolocation/payment are denied outright.
   CSP nonce round (Dec 25, 2026): the Content-Security-Policy itself now
   lives in proxy.ts, which mints a per-request nonce so script-src and
   style-src no longer need 'unsafe-inline' (only the narrow
   style-src-attr allowance for React style attributes remains). The
   static headers below stay here so every route — including static
   assets the proxy matcher skips — still carries them. */
const securityHeaders = [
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
  /* cacheComponents/partialPrefetching removed Dec 25, 2026: the cached
     static shell carries no per-request CSP nonce attributes, so the
     nonce CSP would block hydration. Dynamic rendering stamps it. */
  poweredByHeader: false,
  env: {
    // Preview/production data isolation (Dec 26, 2026): bake Vercel's
    // injected VERCEL_ENV into the client so localStorage keys are
    // namespaced per environment (lib/data-env.mjs). Empty outside
    // Vercel = ambiguous production build = storage fail-closed.
    NEXT_PUBLIC_DATA_ENV: process.env.VERCEL_ENV ?? "",
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
