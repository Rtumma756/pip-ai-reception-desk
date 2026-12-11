import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PIP — AI Front Desk & Contact Center",
  description:
    "Your AI receptionist. Your complete business operations. PIP answers calls, books appointments and manages requests — simulated demo, synthetic data only, always free.",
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
