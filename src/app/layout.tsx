import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PokerByDorobantu",
  applicationName: "PokerByDorobantu",
  appleWebApp: { capable: true, title: "PokerByDorobantu", statusBarStyle: "black-translucent" },
  // Metadata icon URLs are not prefixed with basePath; keep "/pokerbydorobantu" in sync with next.config.ts.
  icons: {
    icon: [{ url: "/pokerbydorobantu/pwa-icons/192", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/pokerbydorobantu/pwa-icons/apple", sizes: "180x180", type: "image/png" }],
  },
  other: { "apple-mobile-web-app-capable": "yes", "mobile-web-app-capable": "yes" },
  description: "Poker de seară, solo: mâini de poker, talismane românești, mese tot mai grele. Fără reclame, merge și fără internet.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#5a1a2a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ro" className="h-full">
      <body className="h-full">{children}</body>
    </html>
  );
}
