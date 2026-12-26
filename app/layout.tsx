import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";
import DataEnvBanner from "./DataEnvBanner";

export const metadata: Metadata = {
  title: "PIP — AI Front Desk & Contact Center",
  description:
    "Beta simulated demo: your AI receptionist and complete business operations. No real telephony, SMS or email, synthetic data only, clinical matters route to humans, always free.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  /* CSP nonce round (Dec 25, 2026): reading the per-request nonce here
     opts the shell into dynamic rendering so Next stamps the nonce
     (minted in proxy.ts) onto its inline bootstrap/hydration scripts.
     A statically prerendered shell carries no nonce attributes and
     would be blocked by the nonce CSP. PIP has no server data, so
     the cost is a per-request render of a localStorage-only demo. */
  await headers();
  return (
    <html lang="en">
      {/* Rebrand (Dec 11, 2026): white/ice-blue system, hero mascot +
          activity cards, Command Center. Marker for deploy verification. */}
      <body data-pip-build="rebrand-wholesome">
        <DataEnvBanner demoLabel="Simulated demo data only — no real telephony, SMS or email; clinical matters route to people" />
        {children}
      </body>
    </html>
  );
}
