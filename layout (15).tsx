import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Lantern — the neighbourhood time bank",
    template: "%s · Lantern",
  },
  description:
    "Lantern matches neighbours who need a hand with neighbours who have one, and settles every favour in hours through an open double-entry ledger.",
  applicationName: "Lantern",
};

export const viewport: Viewport = {
  themeColor: "#06090e",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400..900&family=DM+Sans:wght@400..700&family=JetBrains+Mono:wght@400..700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="relative min-h-screen bg-ink-950 font-sans text-mist-100 antialiased">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10"
          style={{
            background:
              "radial-gradient(1100px 620px at 78% -8%, rgba(255,196,107,0.14), transparent 62%)," +
              "radial-gradient(900px 560px at 8% 12%, rgba(62,216,194,0.10), transparent 60%)," +
              "radial-gradient(1200px 780px at 50% 108%, rgba(239,159,201,0.09), transparent 62%)",
          }}
        />
        <div aria-hidden="true" className="grain pointer-events-none fixed inset-0 -z-10" />
        {children}
      </body>
    </html>
  );
}
