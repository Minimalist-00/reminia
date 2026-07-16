import type { Metadata, Viewport } from "next";
import { M_PLUS_Rounded_1c } from "next/font/google";
import "./globals.css";

const mPlusRounded = M_PLUS_Rounded_1c({
  weight: ["400", "500", "700", "800"],
  subsets: ["latin"],
  variable: "--font-m-plus-rounded",
});

export const metadata: Metadata = {
  title: "Reminia",
  description: "時間を超えた出会いを記録するアプリケーション",
  manifest: "/manifest.json", // PWAの準備
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

import { ThemeProvider } from "@/components/ThemeProvider";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { Toaster } from "sonner";
import { AuthListener } from "@/components/AuthListener";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja" className={`${mPlusRounded.variable}`} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=block"
          rel="stylesheet"
        />
        {/* 初期ロード時のちらつき防止用スクリプト */}
        <script
          id="theme-initializer"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `
              try {
                if (localStorage.getItem('reminia_theme') === 'dark' || (!('reminia_theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                  document.documentElement.classList.add('dark')
                } else {
                  document.documentElement.classList.remove('dark')
                }
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body className="min-h-screen bg-[var(--background)] text-[var(--foreground)] overflow-x-clip">
        {/* スマホ横向き非対応オーバーレイ */}
        <div className="rotate-overlay" aria-hidden="true">
          <span className="rotate-overlay__icon">📱</span>
          <p className="rotate-overlay__text">
            縦向きでご利用ください
            <br />
            <span style={{ fontSize: '0.85rem', opacity: 0.7 }}>Please rotate your device</span>
          </p>
        </div>
        <div className="w-full min-h-screen flex flex-col relative">
          <ThemeProvider>
            <LanguageProvider>
              <AuthListener />
              {children}
            </LanguageProvider>
          </ThemeProvider>
          <Toaster richColors position="top-center" style={{ top: '76px' }} />
        </div>
      </body>
    </html>
  );
}
