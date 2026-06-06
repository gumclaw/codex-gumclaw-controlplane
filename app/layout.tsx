import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Codex × Gumclaw — Control Plane",
  description:
    "A unified control plane: talk to Gumclaw, steer Codex. Handoffs as first-class events, linked transcripts, centralized approvals.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover" as const,
  themeColor: "#0b0d12",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
