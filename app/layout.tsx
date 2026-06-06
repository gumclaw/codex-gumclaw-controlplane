import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "aescripts × AEbot — Control Plane",
  description:
    "A phone-native ops control plane for the aescripts + aeplugins marketplace: licenses, author payouts, piracy, and version-compat support — Health / AEbot / Approvals / Feed / Settings.",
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
