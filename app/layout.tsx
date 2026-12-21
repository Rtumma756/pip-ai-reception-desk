import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PIP — AI Front Desk & Contact Center",
  description:
    "Beta simulated demo: your AI receptionist and complete business operations. No real telephony, SMS or email, synthetic data only, clinical matters route to humans, always free.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      {/* Rebrand (Dec 11, 2026): white/ice-blue system, hero mascot +
          activity cards, Command Center. Marker for deploy verification. */}
      <body data-pip-build="rebrand-wholesome">{children}</body>
    </html>
  );
}
