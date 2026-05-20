import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { BottomNav } from "@/components/bottom-nav";
import { Providers } from "@/components/providers";
import { PwaRegister } from "@/components/pwa-register";
import "./globals.css";

export const metadata: Metadata = {
  title: "QuickMemo Calendar",
  description: "Fast notes and reminder capture with optional Google Calendar sync.",
  manifest: "/manifest.webmanifest",
  applicationName: "QuickMemo Calendar",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "QuickMemo"
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" }
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }]
  },
  other: {
    "mobile-web-app-capable": "yes"
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#111111"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <head>
        <link
          rel="apple-touch-startup-image"
          href="/splash/apple-splash-1170x2532.png"
          media="(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3)"
        />
      </head>
      <body>
        <Providers>
          <PwaRegister />
          <div className="min-h-dvh pb-24 md:pb-0">
            <header className="sticky top-0 z-30 border-b bg-background/92 pt-[env(safe-area-inset-top)] backdrop-blur">
              <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
                <Link href="/" className="space-y-0.5">
                  <div className="text-base font-semibold tracking-normal sm:text-lg">
                    QuickMemo Calendar
                  </div>
                  <div className="text-xs text-muted-foreground">
                    จดไว เตือนไว ไม่หลุดงาน
                  </div>
                </Link>
                <nav className="hidden items-center gap-1 text-sm md:flex">
                  <Link className="rounded-md px-3 py-2 hover:bg-muted" href="/">
                    Quick
                  </Link>
                  <Link className="rounded-md px-3 py-2 hover:bg-muted" href="/today">
                    Today
                  </Link>
                  <Link className="rounded-md px-3 py-2 hover:bg-muted" href="/notes">
                    Notes
                  </Link>
                  <Link className="rounded-md px-3 py-2 hover:bg-muted" href="/upcoming">
                    Upcoming
                  </Link>
                  <Link className="rounded-md px-3 py-2 hover:bg-muted" href="/settings">
                    Settings
                  </Link>
                </nav>
              </div>
            </header>
            {children}
            <BottomNav />
          </div>
        </Providers>
      </body>
    </html>
  );
}
