import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { MotionProvider } from "@/components/motion";
import { NavSlot } from "@/components/nav-slot";
import { BRAND, SITE_URL } from "@/lib/brand";
import { TOURNAMENT_NAME } from "@/lib/tournament";
import "./globals.css";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const description =
  "Live-Tabelle, Tische und Spielplan des Kühbach Turniers: Beerpong, jeder gegen jeden, mit Halbfinale und Finale.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TOURNAMENT_NAME, template: `%s | ${TOURNAMENT_NAME}` },
  description,
  applicationName: TOURNAMENT_NAME,
  openGraph: {
    type: "website",
    locale: "de_DE",
    siteName: TOURNAMENT_NAME,
    title: TOURNAMENT_NAME,
    description,
    url: "/",
  },
  twitter: { card: "summary_large_image", title: TOURNAMENT_NAME, description },
  appleWebApp: { title: "Beerpong", statusBarStyle: "default" },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: BRAND.page,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className={figtree.variable}>
      <body className="antialiased">
        <MotionProvider>
          <div className="relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col">
            <main className="flex flex-1 flex-col px-4 pb-24 pt-4">{children}</main>
            <NavSlot />
          </div>
        </MotionProvider>
        <Suspense fallback={null}>
          <AutoRefresh />
        </Suspense>
      </body>
    </html>
  );
}
