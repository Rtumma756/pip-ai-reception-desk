import { NextResponse, type NextRequest } from "next/server";

/**
 * CSP nonce round (Dec 25, 2026, Preview only): replaces the static
 * 'unsafe-inline' script/style allowances from the Dec 21 audit CSP
 * (previously in next.config.ts) with a per-request nonce.
 *
 *  - script-src: 'self' + nonce + 'strict-dynamic' — Next stamps the
 *    nonce on its bootstrap/hydration inline scripts and chunk tags;
 *    strict-dynamic lets those trusted scripts load further chunks.
 *    No 'unsafe-inline', no 'unsafe-eval' (dev-only exception below,
 *    Next dev tooling needs eval; production never gets it).
 *  - style-src: 'self' + nonce covers stylesheet <link>/<style>
 *    elements. React inline `style={{...}}` props render as style
 *    ATTRIBUTES, which a nonce cannot authorise, so the narrow
 *    style-src-attr 'unsafe-inline' remains for attributes only —
 *    it does not permit injected <style> elements. Recorded as the
 *    residual in QUALITY-BAR.md.
 *  - Everything else is unchanged from the Dec 21 audit CSP: the two
 *    concept GIFs come from raw.githubusercontent.com (deploy upload
 *    cap), microphone stays same-origin for the simulated voice demo,
 *    camera/geolocation/payment denied via Permissions-Policy in
 *    next.config.ts.
 *
 * The nonce is forwarded as the x-nonce request header and the CSP is
 * set on the request headers too, which is how Next picks the nonce
 * up for the scripts/styles it renders.
 */
export function proxy(req: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV === "development";

  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'nonce-${nonce}'`,
    "style-src-attr 'unsafe-inline'",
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

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const res = NextResponse.next({ request: { headers: requestHeaders } });
  res.headers.set("Content-Security-Policy", csp);
  return res;
}

export const config = {
  matcher: [
    /*
     * All routes except Next static/image assets and public files
     * with an extension (posters, voice mp3s, favicon) — those need
     * no CSP and skipping them keeps the nonce off cacheable assets.
     * Prefetch requests are skipped so a prefetched shell never
     * carries a stale nonce.
     */
    {
      source: "/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
