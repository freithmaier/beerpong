import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { Backdrop } from "@/components/backdrop";
import { MotionProvider } from "@/components/motion";
import { NavSlot } from "@/components/nav-slot";
import { TOURNAMENT_NAME } from "@/lib/tournament";
import "./globals.css";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: { default: TOURNAMENT_NAME, template: `%s | ${TOURNAMENT_NAME}` },
  description: "Tabellen, Tische und Spielplan des Beerpong Turniers.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#e9ebf4",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className={figtree.variable}>
      <body className="antialiased">
        <MotionProvider>
          <Backdrop />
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
