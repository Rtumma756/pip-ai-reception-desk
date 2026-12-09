import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PIP — AI Reception Desk",
  description:
    "One business number. Every callback tied to its ticket. PIP answers, listens, and books the new slot — simulated demo, synthetic data only.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
