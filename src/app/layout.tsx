import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { BottomBar, Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { RoleGate } from "@/components/RoleGate";
import { BRAND, DOMAIN } from "@/lib/config";

const inter = Inter({ subsets: ["latin"] });

// Render every page per request. Hostinger's CDN caches any page marked
// "s-maxage" and ignores Next's "Vary: RSC" header, so a statically built page
// (like /owner) could get stuck serving the raw React data instead of HTML.
// Dynamic pages are sent with "private, no-store", which the CDN never caches.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(`https://${DOMAIN}`),
  alternates: { canonical: "./" }, // each page names its own address, without www or ?filters
  title: `${BRAND} · Accounts and finance jobs in Delhi NCR`,
  description: "Find accounts and finance jobs in Delhi NCR, or hire accountants who have passed a live skill test.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body className={`${inter.className} min-h-screen bg-slate-50 text-navy antialiased`}>
        <StoreProvider>
          <Nav />
          <main className="mx-auto max-w-6xl px-4 py-6 sm:py-10"><RoleGate>{children}</RoleGate></main>
          <Footer />
          <BottomBar />
        </StoreProvider>
      </body>
    </html>
  );
}
